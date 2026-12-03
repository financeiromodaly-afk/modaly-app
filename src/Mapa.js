import React, { useMemo } from 'react';
import { View } from 'react-native';
import { WebView } from 'react-native-webview';
import { C } from './theme';

// Mapa OpenStreetMap (Leaflet) — sem chave do Google.
// marcadores: [{lat,lng,titulo,cor}] ; trajeto: [{lat,lng}]
export default function Mapa({ marcadores = [], trajeto = [], altura = 300, style }) {
  const html = useMemo(() => `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#m{margin:0;height:100%;background:#111}.lbl{background:#151517;color:#fff;border:1px solid ${C.gold};border-radius:6px;padding:2px 6px;font:12px sans-serif;white-space:nowrap}</style></head>
<body><div id="m"></div><script>
var M=${JSON.stringify(marcadores.filter((p) => p && p.lat))}, T=${JSON.stringify(trajeto.filter((p) => p && p.lat).map((p) => [p.lat, p.lng]))};
var map=L.map('m',{zoomControl:true,attributionControl:true}).setView([-23.55,-46.63],11);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(map);
var b=[];
if(T.length>1){L.polyline(T,{color:'${C.gold}',weight:5}).addTo(map);b=b.concat(T);
 L.circleMarker(T[0],{radius:7,color:'#3fb56b',fillOpacity:1}).addTo(map).bindTooltip('Início');}
M.forEach(function(p){var c=p.cor||'${C.gold}';
 L.circleMarker([p.lat,p.lng],{radius:9,color:'#fff',weight:2,fillColor:c,fillOpacity:1}).addTo(map)
  .bindTooltip(p.titulo||'',{permanent:!!p.fixo,direction:'top',className:'lbl'});b.push([p.lat,p.lng]);});
if(b.length==1)map.setView(b[0],15);else if(b.length>1)map.fitBounds(b,{padding:[30,30]});
</script></body></html>`, [JSON.stringify(marcadores), trajeto.length]);
  return (
    <View style={[{ height: altura, borderRadius: 14, overflow: 'hidden', backgroundColor: C.card2 }, style]}>
      <WebView originWhitelist={['*']} source={{ html, baseUrl: 'https://modaly.local/' }} style={{ backgroundColor: C.card2 }} />
    </View>
  );
}
