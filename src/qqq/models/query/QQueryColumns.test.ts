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

import {QInstance} from "@qrunio/qqq-frontend-core/lib/model/metaData/QInstance";
import QQueryColumns from "qqq/models/query/QQueryColumns";

/////////////////////////////////////////////////////////////////////////////////////////
// DataGridUtils drags in the ESM-only markdown stack, which jest doesn't transform -  //
// and is only used here for a column width, so, mock it.                              //
/////////////////////////////////////////////////////////////////////////////////////////
jest.mock("qqq/utils/DataGridUtils", () => ({__esModule: true, default: {getColumnWidthForField: () => 100}}));

describe("QQueryColumns.addColumnForNewField", () =>
{
   function fixture()
   {
      const metaData = new QInstance({
         tables: {
            person: {
               name: "person", label: "Person", readPermission: true, primaryKeyField: "id",
               fields: {
                  id: {name: "id", label: "Id", type: "INTEGER"},
                  firstName: {name: "firstName", label: "First Name", type: "STRING"}
               },
               exposedJoins: []
            }
         }
      });
      return metaData.tables.get("person");
   }

   beforeEach(() =>
   {
      jest.spyOn(console, "warn").mockImplementation(() => undefined);
   });

   afterEach(() =>
   {
      jest.restoreAllMocks();
   });

   it("adds a column for a field with metadata", () =>
   {
      const table   = fixture();
      const columns = new QQueryColumns();
      columns.addColumnForNewField(table, "firstName", true);
      expect(columns.columns.map(c => c.name)).toEqual(["firstName"]);
      expect(columns.columns[0].isVisible).toBe(true);
   });

   it("ignores the grid's synthetic selection column and other fields without metadata, without throwing", () =>
   {
      const table   = fixture();
      const columns = new QQueryColumns();
      columns.addColumnForNewField(table, "firstName", true);

      expect(() => columns.addColumnForNewField(table, "__check__", true)).not.toThrow();
      expect(() => columns.addColumnForNewField(table, "noSuchField", true)).not.toThrow();
      expect(() => columns.addColumnForNewField(table, "noSuchJoin.field", true)).not.toThrow();
      expect(() => columns.addColumnForNewField(table, "", true)).not.toThrow();

      /////////////////////////////////////////////////////
      // existing columns are preserved; none were added //
      /////////////////////////////////////////////////////
      expect(columns.columns.map(c => c.name)).toEqual(["firstName"]);
      expect(console.warn).toHaveBeenCalled();
   });
});
