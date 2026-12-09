// Shares a finished session as a GPX file via the OS share sheet. No network
// call of any kind happens here — what the client does with the share sheet
// afterwards (AirDrop, WhatsApp, their own cloud, a manual Strava import) is
// entirely their own choice, outside this app.
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { getRoutePoints } from "../data/repo";
import { buildGpx } from "./gpx";

export async function shareSessionAsGpx(sessionId: string, trainingTitle: string) {
  const points = await getRoutePoints(sessionId);
  if (points.length === 0) {
    throw new Error("Geen GPS-route vastgelegd voor deze training.");
  }

  const gpx = buildGpx(trainingTitle, points.map((p) => ({ lat: p.lat, lng: p.lng, elevationM: p.elevationM, recordedAt: p.recordedAt })));
  const fileUri = `${FileSystem.cacheDirectory}sessie-${sessionId}.gpx`;
  await FileSystem.writeAsStringAsync(fileUri, gpx, { encoding: FileSystem.EncodingType.UTF8 });

  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error("Delen is niet beschikbaar op dit toestel.");
  }
  await Sharing.shareAsync(fileUri, { mimeType: "application/gpx+xml", dialogTitle: "Deel je training" });
}
