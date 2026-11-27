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

import {buildMapMarkers} from "qqq/components/widgets/misc/USMapMarkers";

describe("buildMapMarkers", () =>
{
   it("maps each supplied marker (the backend's mapMarkerList) to its name and coordinates", () =>
   {
      expect(buildMapMarkers({
         height: "300px",
         mapMarkerList: [{name: "Owned Chicago", latitude: 41.8781, longitude: -87.6298}, {name: "Denver", latitude: 39.7392, longitude: -104.9903}]
      })).toEqual([
         {name: "Owned Chicago", latLng: [41.8781, -87.6298]},
         {name: "Denver", latLng: [39.7392, -104.9903]}
      ]);
   });

   it("also accepts the alternate `markers` property, preferring mapMarkerList", () =>
   {
      expect(buildMapMarkers({markers: [{name: "A", latitude: 1, longitude: 2}]})).toEqual([{name: "A", latLng: [1, 2]}]);
      expect(buildMapMarkers({
         mapMarkerList: [{name: "A", latitude: 1, longitude: 2}],
         markers: [{name: "B", latitude: 3, longitude: 4}]
      })).toEqual([{name: "A", latLng: [1, 2]}]);
   });

   it("shows no markers when none are supplied (not fixed demo locations)", () =>
   {
      expect(buildMapMarkers(undefined)).toEqual([]);
      expect(buildMapMarkers(null)).toEqual([]);
      expect(buildMapMarkers({height: "300px"})).toEqual([]);
      expect(buildMapMarkers({mapMarkerList: []})).toEqual([]);
      expect(buildMapMarkers({mapMarkerList: "not a list"})).toEqual([]);
   });

   it("accepts numeric strings, and skips invalid markers while keeping valid ones", () =>
   {
      expect(buildMapMarkers({
         mapMarkerList: [
            {name: "String coords", latitude: "40.5", longitude: "-74.25"},
            {name: "Missing longitude", latitude: 10},
            {name: "Not numeric", latitude: "north", longitude: 5},
            {name: "Out of range", latitude: 91, longitude: 0},
            {name: "Out of range 2", latitude: 0, longitude: -181},
            {name: "Infinite", latitude: Infinity, longitude: 0},
            {name: "Empty string", latitude: "", longitude: 0},
            null,
            "garbage",
            {latitude: 1, longitude: 2}
         ]
      })).toEqual([
         {name: "String coords", latLng: [40.5, -74.25]},
         {name: "", latLng: [1, 2]}
      ]);
   });
});
