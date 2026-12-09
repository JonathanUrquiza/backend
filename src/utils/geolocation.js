const EARTH_RADIUS_METERS = 6371000;

const distanceMeters = (latitude1, longitude1, latitude2, longitude2) => {
    const toRadians = (degrees) => degrees * Math.PI / 180;
    const phi1 = toRadians(latitude1);
    const phi2 = toRadians(latitude2);
    const deltaPhi = toRadians(latitude2 - latitude1);
    const deltaLambda = toRadians(longitude2 - longitude1);

    const a = Math.sin(deltaPhi / 2) ** 2
        + Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) ** 2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return EARTH_RADIUS_METERS * c;
};

module.exports = { distanceMeters };
