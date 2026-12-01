'use strict';
const { aiEnabled, imagesEnabled } = require('../lib/ai');
module.exports = (req, res) => res.status(200).json({ ai: aiEnabled(), images: imagesEnabled() });
