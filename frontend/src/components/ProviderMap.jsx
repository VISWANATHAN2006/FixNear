import { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import { Link } from 'react-router-dom'
import { formatCurrency } from '../utils/constants'

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

const customerIcon = new L.DivIcon({
  className: 'custom-customer-pin',
  html: `<div style="width:16px;height:16px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 0 0 4px rgba(37,99,235,0.25);"></div>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
})

function RecenterMap({ center }) {
  const map = useMap()
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom())
    }
  }, [center, map])
  return null
}

export default function ProviderMap({
  providers = [],
  userLocation = null,
  radiusKm = null,
  height = '440px',
  zoom = 12,
}) {
  const validProviders = providers.filter((p) => p.latitude && p.longitude)
  const defaultCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : validProviders.length > 0
    ? [validProviders[0].latitude, validProviders[0].longitude]
    : [12.9716, 77.5946]

  return (
    <div
      className="rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-slate-100"
      style={{ height }}
    >
      <MapContainer center={defaultCenter} zoom={zoom} className="w-full h-full">
        <RecenterMap center={defaultCenter} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {userLocation && (
          <>
            <Marker position={[userLocation.lat, userLocation.lng]} icon={customerIcon}>
              <Popup>
                <div className="text-xs font-semibold text-blue-700">Your Selected Location</div>
              </Popup>
            </Marker>
            {radiusKm && (
              <Circle
                center={[userLocation.lat, userLocation.lng]}
                radius={radiusKm * 1000}
                pathOptions={{ color: '#2563eb', fillColor: '#3b82f6', fillOpacity: 0.08 }}
              />
            )}
          </>
        )}

        {validProviders.map((prov) => (
          <Marker key={prov.id} position={[prov.latitude, prov.longitude]}>
            <Popup>
              <div className="min-w-[180px] space-y-1">
                <p className="font-bold text-slate-900 text-sm">{prov.business_name}</p>
                <p className="text-xs text-slate-500">
                  {prov.categories?.join(', ') || 'Local Service'}
                </p>
                <div className="text-xs text-slate-700 flex items-center justify-between pt-1">
                  <span>★ {Number(prov.avg_rating || 0).toFixed(1)}</span>
                  {prov.min_price && (
                    <span className="font-semibold">From {formatCurrency(prov.min_price)}</span>
                  )}
                </div>
                {prov.distance_km !== null && prov.distance_km !== undefined && (
                  <p className="text-xs text-emerald-700 font-medium">{prov.distance_km} km away</p>
                )}
                <Link
                  to={`/providers/${prov.id}`}
                  className="mt-2 inline-block w-full text-center px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                >
                  View Profile
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  )
}
