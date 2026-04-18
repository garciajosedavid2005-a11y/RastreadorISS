const map = L.map('map').setView([0, 0], 2);

L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap'
}).addTo(map);

async function obtenerPosicion() {
    const respuesta = await fetch('https://api.wheretheiss.at/v1/satellites/25544');
    const datos = await respuesta.json();
    return datos;
}

async function obtenerAstronautas() {
    const respuesta = await fetch('https://corquaid.github.io/international-space-station-APIs/JSON/people-in-space.json');
    const datos = await respuesta.json();
    return datos.people.filter(astronauta => astronauta.iss === true);
}

let marker = null;
let posiciones = [];
let polyline = null;

const iconoISS = L.icon({
    iconUrl: 'IMG/EstaciónEspacial.png',
    iconSize: [30, 30]
});

async function actualizarMapa() {
    const posicion = await obtenerPosicion();
    if (marker === null) {
        marker = L.marker([posicion.latitude, posicion.longitude], { icon:iconoISS }).addTo(map);
    } else {
        marker.setLatLng([posicion.latitude, posicion.longitude]);
    }

    posiciones.push([posicion.latitude, posicion.longitude]);
    if (polyline === null) {
        polyline = L.polyline(posiciones, { color: 'red' }).addTo(map);
    } else {
        polyline.setLatLngs(posiciones);
    }

    if (posiciones.length > 100) {
        posiciones.shift();
    }

    document.getElementById('latitudValor').textContent = posicion.latitude + '°';
    document.getElementById('longitudValor').textContent = posicion.longitude + '°';
    document.getElementById('altitudValor').textContent = posicion.altitude.toFixed(2) + ' KM';
    document.getElementById('velocidadValor').textContent = posicion.velocity.toFixed(2) + ' KM/H';

    const astronautas = await obtenerAstronautas();
    const listaAstronautas = document.getElementById('astronautasValor');
    listaAstronautas.innerHTML = '';
    astronautas.forEach(astronauta => {
        const li = document.createElement('li');
        li.textContent = astronauta.name + ' (' + astronauta.spacecraft + ')';
        listaAstronautas.appendChild(li);
    });
    

}


function obtenerHora() {
    const horaActual = new Date();
    const horas = horaActual.getHours();
    const minutos = horaActual.getMinutes().toString().padStart(2, '0');
    const segundos = horaActual.getSeconds().toString().padStart(2, '0');

    document.getElementById('reloj').textContent = horas + ':' + minutos + ':' + segundos;

}


for(let cantidadEstrellas = 0 ; cantidadEstrellas <= 1000; cantidadEstrellas++){
    const div = document.createElement('div')
    div.classList.add('estrella');
    div.style.top = Math.random() * 100 + '%';
    div.style.left = Math.random() * 100 + '%';
    document.body.appendChild(div)
}

let userLatitud = null;
let userLongitud = null;

navigator.geolocation.getCurrentPosition(
    function (posicion){
        userLatitud = posicion.coords.latitude;
        userLongitud = posicion.coords.longitude;
        L.marker([userLatitud, userLongitud]).addTo(map);
    },
    function (error){
        document.getElementById('proximoPasoValor').textContent = 'Activa la ubicación para ver cuándo pasará la ISS sobre ti.';
    }
);

async function obtenerTLE() {
    const respuesta = await fetch('https://api.wheretheiss.at/v1/satellites/25544/tles');
    const datos = await respuesta.json();
    return {
    line1: datos.line1,
    line2: datos.line2
    };
}


async function calcularPasos() {
    const obtenerDatos = await obtenerTLE();

    const satrec = satellite.twoline2satrec(obtenerDatos.line1 , obtenerDatos.line2);
    const ahora = new Date();

    for(let minutos = 0 ; minutos < 4320; minutos++){
        const fechaFutura = new Date(ahora.getTime() + minutos * 60000);
        const pocisionFutura = satellite.propagate(satrec, fechaFutura);
        const tiempoGMSTFuturo = satellite.gstime(fechaFutura);
        const coordsFutura = satellite.eciToGeodetic(pocisionFutura.position, tiempoGMSTFuturo);
        const latFutura = satellite.degreesLat(coordsFutura.latitude);
        const lngFutura = satellite.degreesLong(coordsFutura.longitude);

        const distancia = calcularDistancia(userLatitud, userLongitud, latFutura, lngFutura);

        if (distancia < 500){
            document.getElementById('proximoPasoValor').textContent = 'ISS cerca a las: ' + fechaFutura +' Distancia aproximada: ' + distancia.toFixed(0) + ' km ';
            break
        }
    }
}

function calcularDistancia(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; 
}

actualizarMapa();

obtenerHora();
calcularPasos();
setInterval(actualizarMapa, 5000);
setInterval(obtenerHora, 1000);

