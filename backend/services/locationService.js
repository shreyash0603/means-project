const axios = require('axios');
const Hospital = require('../models/Hospital');

/**
 * LocationService — handles GPS and Google Maps API integration
 * From DFD: Location Request → Google Maps API → Coordinate Data
 * From Sequence Diagram: captureGPS() → fetchNearestHospital()
 */

/**
 * captureGPS() — returns coordinates from request body or uses provided coords
 * Per DFD Level 2: Process 2.1 Capture GPS
 */
const captureGPS = (longitude, latitude) => {
  if (
    typeof longitude !== 'number' ||
    typeof latitude !== 'number' ||
    longitude < -180 || longitude > 180 ||
    latitude < -90 || latitude > 90
  ) {
    throw new Error('Invalid GPS coordinates provided');
  }
  return {
    type: 'Point',
    coordinates: [longitude, latitude],
  };
};

/**
 * fetchNearestHospital() — from DFD Level 2: Process 2.2 Fetch Nearest Hospital
 * Uses MongoDB geospatial query (2dsphere index) to find verified hospitals nearby
 * Falls back to Google Maps API if no hospitals in DB
 */
const fetchNearestHospital = async (longitude, latitude, maxDistanceKm = 10) => {
  try {
    // Primary: Query MongoDB for nearest verified hospital
    const nearestHospitals = await Hospital.find({
      isVerified: true,
      availableBeds: { $gt: 0 },
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: maxDistanceKm * 1000, // Convert km to meters
        },
      },
    }).limit(3);

    if (nearestHospitals.length > 0) {
      return nearestHospitals;
    }

    // Fallback: Google Maps Places API
    if (process.env.GOOGLE_MAPS_API_KEY && process.env.GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key') {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/place/nearbysearch/json',
        {
          params: {
            location: `${latitude},${longitude}`,
            radius: maxDistanceKm * 1000,
            type: 'hospital',
            key: process.env.GOOGLE_MAPS_API_KEY,
          },
        }
      );

      if (response.data.results && response.data.results.length > 0) {
        return response.data.results.slice(0, 3).map((place) => ({
          hospitalName: place.name,
          address: place.vicinity,
          location: {
            coordinates: [
              place.geometry.location.lng,
              place.geometry.location.lat,
            ],
          },
          isExternal: true, // Flag: from Google Maps, not DB
          googlePlaceId: place.place_id,
        }));
      }
    }

    // Dev fallback: return mock hospital
    console.warn('[DEV] No hospitals found in DB or Maps API. Returning mock.');
    return [
      {
        hospitalName: 'Nearest General Hospital (Mock)',
        address: 'Near your location',
        contactNumber: '0000000000',
        availableBeds: 10,
        isVerified: true,
        isMock: true,
      },
    ];
  } catch (error) {
    console.error('fetchNearestHospital error:', error.message);
    throw new Error('Could not fetch nearest hospital: ' + error.message);
  }
};

/**
 * getLocationAddress() — reverse geocode coordinates to address
 * From DFD: Location Request → Google Maps API
 */
const getLocationAddress = async (longitude, latitude) => {
  try {
    if (process.env.GOOGLE_MAPS_API_KEY && process.env.GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key') {
      const response = await axios.get(
        'https://maps.googleapis.com/maps/api/geocode/json',
        {
          params: {
            latlng: `${latitude},${longitude}`,
            key: process.env.GOOGLE_MAPS_API_KEY,
          },
        }
      );

      if (response.data.results && response.data.results.length > 0) {
        return response.data.results[0].formatted_address;
      }
    }
    return `${latitude}, ${longitude}`; // Fallback to raw coords
  } catch (error) {
    return `${latitude}, ${longitude}`;
  }
};

module.exports = { captureGPS, fetchNearestHospital, getLocationAddress };
