// Builds a GPX file from a session's route — the local replacement for
// "upload to Strava". The resulting file is handed to the OS share sheet;
// this app never sends it anywhere itself.
export interface GpxPoint {
  lat: number;
  lng: number;
  elevationM?: number | null;
  recordedAt: string;
}

function escapeXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function buildGpx(name: string, points: GpxPoint[]): string {
  const trkpts = points
    .map((p) => {
      const ele = p.elevationM != null ? `<ele>${p.elevationM.toFixed(1)}</ele>` : "";
      return `      <trkpt lat="${p.lat}" lon="${p.lng}">${ele}<time>${p.recordedAt}</time></trkpt>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Hezenberg Hardlopen" xmlns="http://www.topografix.com/GPX/1/1">
  <trk>
    <name>${escapeXml(name)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
}
