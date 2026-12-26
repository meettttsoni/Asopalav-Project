const express = require('express');
const {
  submitContact,
  bookVideoCall,
  subscribeNewsletter,
  checkDelivery
} = require('../controllers/inquiryController');

const router = express.Router();

router.post('/contact', submitContact);
router.post('/video-calls', bookVideoCall);
router.post('/newsletter', subscribeNewsletter);
router.post('/delivery/check', checkDelivery);

module.exports = router;
