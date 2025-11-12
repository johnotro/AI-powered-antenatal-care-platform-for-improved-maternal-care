import { useEffect, useMemo, useState } from 'react'
import { MapPin, Navigation, Phone, Clock, Star, Search, Crosshair } from 'lucide-react'

const DEFAULT_COORDINATES = { lat: -1.0332, lng: 37.0692 }

const DEFAULT_FACILITIES = [
    {
      id: 1,
    name: 'Thika Level 5 Hospital',
    distance: '2.3 km',
    address: 'Kiambu Road, Thika',
    phone: '+254 20 232 1000',
    hours: '24/7',
      rating: 4.5,
    type: 'Hospital',
    services: ['ANC', 'Delivery', 'Emergency', 'Lab'],
    coordinates: { lat: -1.0332, lng: 37.0692 },
    },
    {
      id: 2,
    name: 'Maryhill Clinic',
    distance: '3.1 km',
    address: 'Kenol Road, Thika',
    phone: '+254 20 232 2000',
    hours: 'Mon-Sat: 8AM-6PM',
      rating: 4.3,
    type: 'Clinic',
    services: ['ANC', 'Immunization', 'Consultation'],
    coordinates: { lat: -1.0232, lng: 37.0792 },
    },
    {
      id: 3,
    name: 'Kiandutu Health Center',
    distance: '5.4 km',
    address: 'Kiandutu Estate, Thika',
    phone: '+254 20 232 3000',
    hours: 'Mon-Fri: 8AM-5PM',
      rating: 4.0,
    type: 'Health Center',
    services: ['ANC', 'Immunization', 'Vaccination'],
    coordinates: { lat: -1.0432, lng: 37.0592 },
    },
    {
      id: 4,
      name: "St. Mary's Hospital",
    distance: '4.2 km',
    address: 'Garissa Road, Thika',
    phone: '+254 20 232 4000',
    hours: '24/7',
      rating: 4.7,
    type: 'Hospital',
    services: ['ANC', 'Delivery', 'Emergency', 'Surgery'],
    coordinates: { lat: -1.0132, lng: 37.0892 },
    },
    {
      id: 5,
    name: 'Blue Post Health Center',
    distance: '6.8 km',
    address: 'Blue Post Road, Thika',
    phone: '+254 20 232 5000',
    hours: 'Mon-Fri: 8AM-4PM',
      rating: 4.1,
    type: 'Health Center',
    services: ['ANC', 'Immunization'],
    coordinates: { lat: -1.0532, lng: 37.0492 },
    },
  ]

export default function NearestFacilities({ profile = {} }) {
  const [searchQuery, setSearchQuery] = useState('')
  const [userLocation, setUserLocation] = useState(profile.coordinates || DEFAULT_COORDINATES)
  const [locStatus, setLocStatus] = useState(
    profile.coordinates ? 'Using saved location' : 'Detecting your location…'
  )
  const [usingDetectedLocation, setUsingDetectedLocation] = useState(!!profile.coordinates)

  useEffect(() => {
    if (profile.coordinates) {
      setLocStatus('Using saved location')
      return
    }

    if (!navigator.geolocation) {
      setLocStatus('Location services unavailable — showing default facilities')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
        setLocStatus('Nearby facilities based on your current location')
        setUsingDetectedLocation(true)
      },
      (error) => {
        console.warn('Geolocation error:', error)
        setLocStatus('Unable to detect location — showing default facilities')
        setUsingDetectedLocation(!!profile.coordinates)
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 5 * 60 * 1000,
      }
    )
  }, [profile.coordinates])

  const haversineDistanceKm = (from, to) => {
    const toRad = (value) => (value * Math.PI) / 180
    const R = 6371
    const dLat = toRad(to.lat - from.lat)
    const dLon = toRad(to.lng - from.lng)
    const lat1 = toRad(from.lat)
    const lat2 = toRad(to.lat)

    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.sin(dLon / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const facilities = useMemo(() => {
    if (Array.isArray(profile.preferredFacilities) && profile.preferredFacilities.length > 0) {
      return profile.preferredFacilities.map((facility, index) => ({
        id: facility.id || index,
        name: facility.name,
        address: facility.address || 'No address provided',
        phone: facility.phone || profile.phone || '+254',
        hours: facility.hours || 'Call for opening hours',
        rating: facility.rating || 4.2,
        type: facility.type || 'Clinic',
        services: facility.services || ['ANC', 'Consultation'],
        coordinates: facility.coordinates || DEFAULT_COORDINATES,
      }))
    }
    return DEFAULT_FACILITIES
  }, [profile])

  const facilitiesWithDistance = useMemo(() => {
    return facilities
      .map((facility) => {
        const coords = facility.coordinates || DEFAULT_COORDINATES
        const distanceKm = haversineDistanceKm(userLocation, coords)
        return {
          ...facility,
          distanceKm,
        }
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
  }, [facilities, userLocation])

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const filteredFacilities = facilitiesWithDistance.filter((facility) => {
    if (!normalizedQuery) return true
    const inName = facility.name.toLowerCase().includes(normalizedQuery)
    const inAddress = facility.address.toLowerCase().includes(normalizedQuery)
    const inType = facility.type?.toLowerCase().includes(normalizedQuery)
    const inServices = Array.isArray(facility.services)
      ? facility.services.some((service) =>
          service.toLowerCase().includes(normalizedQuery)
  )
      : false
    return inName || inAddress || inType || inServices
  })

  const displayLocation = useMemo(() => {
    if (usingDetectedLocation || (!profile.address && !profile.location)) {
      return `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`
    }
    return profile.address || profile.location || 'Location not provided'
  }, [usingDetectedLocation, userLocation, profile.address, profile.location])

  const handleGetDirections = (facility) => {
    const url = `https://www.google.com/maps/dir/?api=1&origin=${userLocation.lat},${userLocation.lng}&destination=${facility.coordinates.lat},${facility.coordinates.lng}`
    window.open(url, '_blank')
  }

  const handleCall = (phone) => {
    if (!phone) return
    window.open(`tel:${phone}`, '_self')
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#3FBBC0] via-[#4ACED0] to-[#FF7B9C] rounded-xl p-6 shadow-lg">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
            <MapPin className="text-white" size={28} />
          </div>
          <div>
            <h2 className="font-heading text-white text-2xl font-bold">Find Nearest Facilities</h2>
            <p className="font-body text-white/90 text-sm">Discover health centers near you</p>
          </div>
        </div>
        
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search facilities..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-white/30 bg-white/20 backdrop-blur-sm text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50 font-body"
          />
        </div>
      </div>

      {/* Current Location Card */}
      <div className="soft-card p-4 bg-gradient-to-br from-teal-50 to-teal-100 dark:from-gray-800 dark:to-gray-700 border border-teal-200 dark:border-gray-600">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-teal-100 dark:bg-teal-900/30 rounded-lg">
            <Crosshair className="text-[#3FBBC0]" size={20} />
          </div>
          <div>
            <p className="font-body text-sm text-gray-600 dark:text-gray-400">{locStatus}</p>
            <p className="font-heading font-semibold text-gray-800 dark:text-gray-100">{displayLocation}</p>
          </div>
        </div>
      </div>

      {/* Facilities List */}
      <div className="space-y-4">
        {filteredFacilities.map((facility) => (
          <div
            key={facility.id}
            className="soft-card p-6 slide-up hover:shadow-lg transition-shadow"
          >
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
              {/* Facility Info */}
              <div className="flex-1">
                <div className="flex items-start gap-4 mb-3">
                  <div className="p-3 bg-gradient-to-br from-[#3FBBC0] to-[#FF7B9C] rounded-xl">
                    <MapPin className="text-white" size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-heading text-xl font-bold text-gray-800 dark:text-gray-100">
                        {facility.name}
                      </h3>
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                        facility.type === 'Hospital' 
                          ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300'
                          : 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'
                        }`}
                      >
                        {facility.type}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-1 mb-2">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          size={14}
                          className={i < Math.floor(facility.rating) ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}
                        />
                      ))}
                      <span className="font-body text-sm text-gray-600 dark:text-gray-400 ml-1">
                        {facility.rating.toFixed(1)}
                      </span>
                    </div>

                    <p className="font-body text-sm text-gray-600 dark:text-gray-400 mb-2 flex items-center gap-2">
                      <MapPin size={16} className="text-gray-400" />
                      {facility.address}
                    </p>

                    <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <p className="flex items-center gap-2">
                        <Navigation size={16} className="text-[#3FBBC0]" />
                        {facility.distanceKm < 0.1
                          ? '< 100 m'
                          : `${facility.distanceKm.toFixed(1)} km`}
                      </p>
                      <p className="flex items-center gap-2">
                        <Clock size={16} className="text-[#FF7B9C]" />
                        {facility.hours}
                      </p>
                    </div>

                    {/* Services */}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {facility.services.map((service, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-1 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-300 rounded-full text-xs font-medium"
                        >
                          {service}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2 md:min-w-[140px]">
                <button
                  onClick={() => handleGetDirections(facility)}
                  className="px-4 py-2 bg-gradient-to-r from-[#3FBBC0] to-[#FF7B9C] text-white rounded-lg font-heading font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <Navigation size={18} />
                  Directions
                </button>
                <button
                  onClick={() => handleCall(facility.phone)}
                  disabled={!facility.phone}
                  className={`px-4 py-2 border rounded-lg font-body font-medium flex items-center justify-center gap-2 transition-colors ${
                    facility.phone
                      ? 'bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 text-gray-800 dark:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-600'
                      : 'bg-gray-100 dark:bg-gray-700/40 border-gray-200 dark:border-gray-600 text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <Phone size={18} />
                  Call
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredFacilities.length === 0 && (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          <MapPin className="mx-auto mb-4 opacity-50" size={48} />
          <p className="font-body">No facilities found matching your search.</p>
        </div>
      )}
    </div>
  )
}











