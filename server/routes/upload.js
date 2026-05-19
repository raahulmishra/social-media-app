const express = require('express');

const streamifier = require('streamifier');

const router = express.Router();

const upload = require('../middleware/upload');

const auth = require('../middleware/auth');

const cloudinary = require('../config/cloudinary');

router.post(
  '/',
  auth,
  upload.single('image'),
  async (req, res) => {
    try {

      if (!req.file) {
        return res.status(400).json({
          message: 'No file uploaded',
        });
      }

      const streamUpload = (req) => {
        return new Promise((resolve, reject) => {

          const stream = cloudinary.uploader.upload_stream(
            {
              folder: 'social-media-app',
            },

            (error, result) => {

              if (result) {
                resolve(result);
              } else {
                reject(error);
              }
            }
          );

          streamifier.createReadStream(req.file.buffer).pipe(stream);
        });
      };

      const result = await streamUpload(req);

      res.status(200).json({
        imageUrl: result.secure_url,
      });

    } catch (error) {

      console.error(error);

      res.status(500).json({
        message: error.message,
      });
    }
  }
);

module.exports = router;