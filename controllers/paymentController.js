const Razorpay = require('razorpay');
const crypto   = require('crypto');
const Payment  = require('../models/Payment');
const Document = require('../models/Document');

const isDummy = () => process.env.PAYMENT_MODE === 'dummy';

const getRazorpay = () =>
  new Razorpay({
    key_id:     process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

exports.createOrder = async (req, res) => {
  try {
    const { documentId } = req.body;

    const doc = await Document.findById(documentId).populate('templateId', 'price name');
    if (!doc)
      return res.status(404).json({ success: false, message: 'Document not found.' });
    if (doc.userId.toString() !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    if (doc.status === 'paid')
      return res.status(400).json({ success: false, message: 'Document already paid.' });

    const price  = doc.templateId.price;
    const amount = price * 100; // paise

    // ── Dummy mode ────────────────────────────────────────────────────────────
    if (isDummy()) {
      const dummyOrderId = `dummy_order_${Date.now()}`;

      await Payment.create({
        userId:          req.user.id,
        documentId,
        razorpayOrderId: dummyOrderId,
        amount:          price,
        description:     `[TEST] Payment for ${doc.templateId.name}`,
      });

      return res.status(201).json({
        success: true,
        order: {
          orderId:  dummyOrderId,
          amount,
          currency: 'INR',
          keyId:    'dummy',
          isDummy:  true,
        },
      });
    }

    // ── Live Razorpay mode ────────────────────────────────────────────────────
    const razorpay = getRazorpay();
    const order    = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt:  `receipt_${documentId}`,
      notes:    { documentId, userId: req.user.id },
    });

    await Payment.create({
      userId:          req.user.id,
      documentId,
      razorpayOrderId: order.id,
      amount:          price,
      description:     `Payment for ${doc.templateId.name}`,
    });

    res.status(201).json({
      success: true,
      order: {
        orderId:  order.id,
        amount:   order.amount,
        currency: order.currency,
        keyId:    process.env.RAZORPAY_KEY_ID,
        isDummy:  false,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.verifyPayment = async (req, res) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, documentId } = req.body;

    // ── Dummy mode ────────────────────────────────────────────────────────────
    if (isDummy() || razorpayOrderId?.startsWith('dummy_')) {
      const payment = await Payment.findOneAndUpdate(
        { razorpayOrderId },
        {
          razorpayPaymentId: `dummy_pay_${Date.now()}`,
          razorpaySignature: 'dummy_signature',
          status:            'paid',
        },
        { new: true }
      );

      if (!payment)
        return res.status(404).json({ success: false, message: 'Payment record not found.' });

      await Document.findByIdAndUpdate(documentId, { status: 'paid' });

      return res.status(200).json({
        success: true,
        message: 'Test payment verified successfully.',
        payment,
      });
    }

    // ── Live Razorpay signature verification ──────────────────────────────────
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    if (expectedSignature !== razorpaySignature)
      return res.status(400).json({ success: false, message: 'Invalid payment signature.' });

    const payment = await Payment.findOneAndUpdate(
      { razorpayOrderId },
      { razorpayPaymentId, razorpaySignature, status: 'paid' },
      { new: true }
    );

    if (!payment)
      return res.status(404).json({ success: false, message: 'Payment record not found.' });

    await Document.findByIdAndUpdate(documentId, { status: 'paid' });

    res.status(200).json({
      success: true,
      message: 'Payment verified successfully.',
      payment,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getPaymentHistory = async (req, res) => {
  try {
    const payments = await Payment.find({ userId: req.user.id })
      .populate('documentId', 'title status')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
