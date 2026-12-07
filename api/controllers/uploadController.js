const cloudinary = require('cloudinary').v2;

const parseUploadUrl = (value) => {
  if (typeof value !== 'string' || value.trim().length === 0 || value.length > 2048) {
    return { valid: false, error: 'link must be a non-empty URL of at most 2048 characters' };
  }
  try {
    const url = new URL(value.trim());
    if (!['http:', 'https:'].includes(url.protocol) || !url.hostname ||
        url.username || url.password) {
      return { valid: false, error: 'link must be an HTTP or HTTPS URL without credentials' };
    }
    return { valid: true, value: url.toString() };
  } catch (error) {
    return { valid: false, error: 'link must be a valid HTTP or HTTPS URL' };
  }
};

// Upload photo from file (multipart form data)
exports.uploadPhoto = async (req, res) => {
  try {
    const files = req.files;
    if (!files || files.length === 0) {
      return res.status(400).json({ message: 'No files provided' });
    }

    const uploadPromises = files.map((file) =>
      cloudinary.uploader.upload(file.path, {
        folder: 'OffbeatTravelIndia/Places',
        resource_type: 'auto',
      })
    );

    const results = await Promise.all(uploadPromises);
    const urls = results.map((result) => result.secure_url);

    res.status(200).json(urls);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({
      message: 'Error uploading files',
    });
  }
};

// Upload photo from URL link
exports.uploadByLink = async (req, res) => {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const parsedUrl = parseUploadUrl(body.link);
    if (!parsedUrl.valid) {
      return res.status(400).json({ message: parsedUrl.error });
    }

    const result = await cloudinary.uploader.upload(parsedUrl.value, {
      folder: 'OffbeatTravelIndia/Places',
      resource_type: 'auto',
    });

    res.status(200).json(result.secure_url);
  } catch (error) {
    console.error('Upload by link error:', error);
    res.status(500).json({
      message: 'Error uploading from link',
    });
  }
};
