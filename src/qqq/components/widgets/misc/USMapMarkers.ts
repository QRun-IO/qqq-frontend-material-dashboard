/*
 * QQQ - Low-code Application Framework for Engineers.
 * Copyright (C) 2021-2025.  Kingsrook, LLC
 * 651 N Broad St Ste 205 # 6917 | Middletown DE 19709 | United States
 * contact@kingsrook.com
 * https://github.com/Kingsrook/
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     https://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

export interface VectorMapMarker
{
   name: string;
   latLng: [number, number];
}

/***************************************************************************
 ** Build the markers for the US map widget from the widget's data - the
 ** backend's `mapMarkerList` (or, alternatively, `markers`), each of which has
 ** a name, latitude and longitude.
 **
 ** Entries that aren't usable (not an object, or a latitude/longitude that is
 ** missing, not numeric, or out of range) are skipped.  If no markers are
 ** supplied, then none are shown.
 ***************************************************************************/
export function buildMapMarkers(data: any): VectorMapMarker[]
{
   const supplied = data?.mapMarkerList ?? data?.markers;
   if (!Array.isArray(supplied))
   {
      return ([]);
   }

   const markers: VectorMapMarker[] = [];
   for (const entry of supplied)
   {
      const latitude  = toFiniteNumber(entry?.latitude);
      const longitude = toFiniteNumber(entry?.longitude);
      if (latitude === null || longitude === null || Math.abs(latitude) > 90 || Math.abs(longitude) > 180)
      {
         continue;
      }

      markers.push({name: entry?.name == null ? "" : String(entry.name), latLng: [latitude, longitude]});
   }

   return (markers);
}

/***************************************************************************
 ** a number, or a numeric string, as a finite number - else null.
 ***************************************************************************/
function toFiniteNumber(value: any): number | null
{
   if (typeof value === "number")
   {
      return (Number.isFinite(value) ? value : null);
   }

   if (typeof value === "string" && value.trim() !== "")
   {
      const parsed = Number(value);
      return (Number.isFinite(parsed) ? parsed : null);
   }

   return (null);
}
