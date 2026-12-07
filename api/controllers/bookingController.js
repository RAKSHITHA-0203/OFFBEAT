const Booking = require('../models/Booking');
const {
  isMongoObjectId,
  parseNonEmptyString,
} = require('../utils/requestValidation');

// Books a place
exports.createBookings = async (req, res) => {
  try {
    const userData = req.user;
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { place, checkIn, checkOut, numOfGuests, name, phone, price } = body;
    const parsedName = parseNonEmptyString(name, { name: 'name', maxLength: 100 });
    const parsedPhone = parseNonEmptyString(phone, { name: 'phone', maxLength: 30 });
    const guests = typeof numOfGuests === 'string' && /^\d+$/.test(numOfGuests.trim())
      ? Number(numOfGuests)
      : numOfGuests;
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const numericPrice = typeof price === 'string' && price.trim() !== ''
      ? Number(price)
      : price;

    if (!userData?.id) {
      return res.status(401).json({ message: 'You are not authorized to create a booking' });
    }
    if (!isMongoObjectId(place)) {
      return res.status(400).json({ message: 'place must be a valid place ID' });
    }
    if (!parsedName.valid) {
      return res.status(400).json({ message: parsedName.error });
    }
    if (!parsedPhone.valid) {
      return res.status(400).json({ message: parsedPhone.error });
    }
    if (!Number.isInteger(guests) || guests < 1 || !Number.isSafeInteger(guests)) {
      return res.status(400).json({ message: 'numOfGuests must be a positive integer' });
    }
    if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
      return res.status(400).json({ message: 'checkIn and checkOut must be valid dates' });
    }
    if (checkOutDate <= checkInDate) {
      return res.status(400).json({ message: 'checkOut must be after checkIn' });
    }
    if (typeof numericPrice !== 'number' || !Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'price must be a non-negative number' });
    }

    const booking = await Booking.create({
      user: userData.id,
      place,
      checkIn: checkInDate,
      checkOut: checkOutDate,
      numOfGuests: guests,
      name: parsedName.value,
      phone: parsedPhone.value,
      price: numericPrice,
    });

    res.status(200).json({
      booking,
    });
  } catch (err) {
    console.error('Booking creation failed:', err);
    res.status(500).json({
      message: 'Internal server error',
    });
  }
};

// Returns user specific bookings
exports.getBookings = async (req, res) => {
  try {
    const userData = req.user;
    if (!userData) {
      return res
        .status(401)
        .json({ error: 'You are not authorized to access this page!' });
    }

    const booking = await Booking.find({ user: userData.id }).populate('place')

    res
      .status(200).json({ booking, success: true })


  } catch (err) {
    console.error('Booking lookup failed:', err);
    res.status(500).json({
      message: 'Internal server error',
    });
  }
};
