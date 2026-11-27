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

import {parseStoredTabIndex} from "qqq/components/widgets/WidgetTabSelection";

describe("parseStoredTabIndex", () =>
{
   it("restores a saved tab that still exists", () =>
   {
      expect(parseStoredTabIndex("0", 2)).toBe(0);
      expect(parseStoredTabIndex("1", 2)).toBe(1);
      expect(parseStoredTabIndex("2", 3)).toBe(2);
   });

   it("returns null when nothing is saved", () =>
   {
      expect(parseStoredTabIndex(null, 2)).toBeNull();
      expect(parseStoredTabIndex(undefined, 2)).toBeNull();
      expect(parseStoredTabIndex("", 2)).toBeNull();
      expect(parseStoredTabIndex("  ", 2)).toBeNull();
   });

   it("returns null for removed (out-of-range) or invalid tabs", () =>
   {
      expect(parseStoredTabIndex("2", 2)).toBeNull();
      expect(parseStoredTabIndex("5", 2)).toBeNull();
      expect(parseStoredTabIndex("-1", 2)).toBeNull();
      expect(parseStoredTabIndex("1.5", 2)).toBeNull();
      expect(parseStoredTabIndex("abc", 2)).toBeNull();
   });

   it("returns null when there are no tabs yet", () =>
   {
      expect(parseStoredTabIndex("1", 0)).toBeNull();
      expect(parseStoredTabIndex("1", null)).toBeNull();
      expect(parseStoredTabIndex("1", undefined)).toBeNull();
   });
});
