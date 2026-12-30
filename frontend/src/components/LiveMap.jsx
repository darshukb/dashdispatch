import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

function createMarkerIcon(bg, border, label) {
  return L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="
      width: 30px; height: 30px;
      border-radius: 9999px;
      background: ${bg};
      border: 3px solid ${border};
      color: white;
      font-weight: 700;
      font-size: 11px;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(11,22,44,0.3);
    ">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -16],
  });
}

export default function LiveMap({
  riders = [],
  orders = [],
  height = '520px',
  center = [12.968, 77.615],
  zoom = 12,
  selectedOrderId = null,
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;
    const map = L.map(mapContainerRef.current, {
      center,
      zoom,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    layerGroupRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Draw orders: pickup markers, destination markers, and route polylines
    orders.forEach((order) => {
      if (order.status === 'Delivered' || order.status === 'Cancelled') return;
      const isSelected = selectedOrderId && order.id === selectedOrderId;

      const pickupIcon = createMarkerIcon('#F97316', '#FFFFFF', 'P');
      const dropIcon = createMarkerIcon('#0B162C', '#FFFFFF', 'D');

      L.marker([order.pickup_lat, order.pickup_lng], { icon: pickupIcon })
        .bindPopup(
          `<div style="min-width:170px">
            <strong>Pickup • ${order.order_code}</strong><br/>
            <span style="font-size:12px;color:#475569">${order.pickup_location}</span><br/>
            <span style="font-size:11px;font-weight:600;color:#EA580C">${order.order_type} • ${order.priority}</span>
          </div>`
        )
        .addTo(group);

      L.marker([order.delivery_lat, order.delivery_lng], { icon: dropIcon })
        .bindPopup(
          `<div style="min-width:170px">
            <strong>Drop • ${order.order_code}</strong><br/>
            <span style="font-size:12px;color:#475569">${order.delivery_address}</span><br/>
            <span style="font-size:11px;color:#0B162C">Customer: ${order.customer_name}</span>
          </div>`
        )
        .addTo(group);

      // Delivery route line (Pickup -> Delivery)
      L.polyline(
        [
          [order.pickup_lat, order.pickup_lng],
          [order.delivery_lat, order.delivery_lng],
        ],
        {
          color: isSelected ? '#10B981' : '#F97316',
          weight: isSelected ? 4 : 2.5,
          dashArray: order.status === 'Pending' ? '6, 8' : undefined,
          opacity: isSelected ? 0.95 : 0.7,
        }
      ).addTo(group);
    });

    // Draw riders
    riders.forEach((rider) => {
      const color =
        rider.availability_status === 'Available'
          ? '#10B981'
          : rider.availability_status === 'Busy'
          ? '#F97316'
          : '#64748B';
      const icon = createMarkerIcon(color, '#FFFFFF', 'R');

      L.marker([rider.current_lat, rider.current_lng], { icon })
        .bindPopup(
          `<div style="min-width:170px">
            <strong>${rider.name} (${rider.rider_code || ''})</strong><br/>
            <span style="font-size:11px;font-weight:600;color:${color}">${rider.availability_status}</span>
            ${rider.vehicle_type ? ` • <span style="font-size:11px">${rider.vehicle_type}</span>` : ''}
            <br/><span style="font-size:11px;color:#475569">Load: ${rider.current_workload ?? 0}/${rider.max_workload ?? 3}</span>
            <br/><span style="font-size:10px;color:#64748B">Simulated GPS Telemetry</span>
          </div>`
        )
        .addTo(group);

      // If rider is assigned to an active order, draw route from rider -> pickup
      if (rider.active_order_id) {
        const ord = orders.find((o) => o.id === rider.active_order_id);
        if (ord && (ord.status === 'Assigned' || ord.status === 'In Transit')) {
          const target =
            ord.status === 'Assigned'
              ? [ord.pickup_lat, ord.pickup_lng]
              : [ord.delivery_lat, ord.delivery_lng];
          L.polyline([[rider.current_lat, rider.current_lng], target], {
            color: '#10B981',
            weight: 3,
            dashArray: '4, 6',
            opacity: 0.9,
          }).addTo(group);
        }
      }
    });
  }, [riders, orders, selectedOrderId]);

  return (
    <div
      ref={mapContainerRef}
      style={{ height }}
      className="w-full rounded-2xl overflow-hidden border border-slate-200 shadow-inner"
    />
  );
}
