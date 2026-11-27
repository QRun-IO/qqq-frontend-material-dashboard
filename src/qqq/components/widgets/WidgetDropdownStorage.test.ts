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

import {shouldStoreDropdownSelections} from "qqq/components/widgets/WidgetDropdownStorage";

describe("shouldStoreDropdownSelections", () =>
{
   it("honors the widget's own meta-data when the container doesn't say (non-parent widgets)", () =>
   {
      expect(shouldStoreDropdownSelections({widgetMetaData: {storeDropdownSelections: true}})).toBe(true);
      expect(shouldStoreDropdownSelections({widgetMetaData: {storeDropdownSelections: false}})).toBe(false);
      expect(shouldStoreDropdownSelections({widgetMetaData: {}})).toBe(false);
      expect(shouldStoreDropdownSelections({})).toBe(false);
      expect(shouldStoreDropdownSelections(undefined)).toBe(false);
   });

   it("lets an explicit prop from the container (e.g., a parent widget) win", () =>
   {
      expect(shouldStoreDropdownSelections({storeDropdownSelections: true, widgetMetaData: {storeDropdownSelections: false}})).toBe(true);
      expect(shouldStoreDropdownSelections({storeDropdownSelections: false, widgetMetaData: {storeDropdownSelections: true}})).toBe(false);
      expect(shouldStoreDropdownSelections({storeDropdownSelections: true})).toBe(true);
   });

   it("treats null/undefined props as not specified", () =>
   {
      expect(shouldStoreDropdownSelections({storeDropdownSelections: undefined, widgetMetaData: {storeDropdownSelections: true}})).toBe(true);
      expect(shouldStoreDropdownSelections({storeDropdownSelections: null, widgetMetaData: {storeDropdownSelections: true}})).toBe(true);
   });
});
