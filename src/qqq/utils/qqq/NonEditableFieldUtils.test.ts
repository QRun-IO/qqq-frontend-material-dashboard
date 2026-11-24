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

import NonEditableFieldUtils from "./NonEditableFieldUtils";

/*******************************************************************************
 ** An order: its key, its dates and its status are not editable.
 *******************************************************************************/
function orderTable(): any
{
   const fields = new Map<string, any>();
   const add = (name: string, label: string, isEditable: boolean, more: any = {}) => fields.set(name, {name, label, isEditable, type: "STRING", ...more});
   add("id", "Id", false);
   add("customer", "Customer", true);
   add("notes", "Notes", true);
   add("status", "Status", false, {defaultValue: "NEW"});
   add("date", "Date", true);
   add("createDate", "Create Date", false);
   add("modifyDate", "Modify Date", false);
   return ({name: "order", label: "Order", primaryKeyField: "id", fields});
}

/*******************************************************************************
 ** A refused save, as the client library hands it over: the message and status,
 ** and the answer itself under errorObject.
 *******************************************************************************/
function refusedSave(status: number, data: any): any
{
   return ({message: data?.error, status, errorObject: {response: {status, data}}});
}


describe("the fields a person may not set", () =>
{
   it("are the fields of the table that are not editable", () =>
   {
      expect(Array.from(NonEditableFieldUtils.getNonEditableFieldNames(orderTable())).sort()).toEqual(["createDate", "id", "modifyDate", "status"]);
   });

   it("include a field whose meta data does not say that it is editable", () =>
   {
      const table = orderTable();
      delete table.fields.get("notes").isEditable;
      expect(NonEditableFieldUtils.getNonEditableFieldNames(table).has("notes")).toBe(true);
   });

   it("are none when there is no table", () =>
   {
      expect(NonEditableFieldUtils.getNonEditableFieldNames(null).size).toBe(0);
   });
});


describe("what a save sends", () =>
{
   const stored = {id: 7, customer: "Acme", notes: null as string, status: "SHIPPED", date: "2026-01-02", createDate: "2026-01-01T00:00:00Z", modifyDate: "2026-01-03T00:00:00Z"};

   it("is only what a person may set, with an emptied field still sent", () =>
   {
      const table = orderTable();
      const sent = NonEditableFieldUtils.withoutValuesFor(stored, NonEditableFieldUtils.getNonEditableFieldNames(table));
      expect(sent).toEqual({customer: "Acme", notes: null, date: "2026-01-02"});
      expect("notes" in sent).toBe(true);
   });

   it("does not change the values it was given", () =>
   {
      const values = {...stored};
      NonEditableFieldUtils.withoutValuesFor(values, ["status", "id"]);
      expect(values).toEqual(stored);
   });

   it("keeps the key of a child record, which says which record the values are for", () =>
   {
      const table = orderTable();
      const sent = NonEditableFieldUtils.withoutValuesFor(stored, NonEditableFieldUtils.getNonEditableFieldNames(table), [table.primaryKeyField]);
      expect(sent).toEqual({id: 7, customer: "Acme", notes: null, date: "2026-01-02"});
   });

   it("keeps a value that is not for a field of the table", () =>
   {
      const sent = NonEditableFieldUtils.withoutValuesFor({...stored, associations: "{}"}, NonEditableFieldUtils.getNonEditableFieldNames(orderTable()));
      expect(sent.associations).toBe("{}");
   });

   it("leaves out every field that is not editable, unless the form offers it as an input", () =>
   {
      const nonEditable = NonEditableFieldUtils.getNonEditableFieldNames(orderTable());

      //////////////////////////////////////////////////////////////////////////////////////////
      // an edit form: every field is on it, and the ones that are not editable are read-only //
      //////////////////////////////////////////////////////////////////////////////////////////
      const editForm = {id: {isEditable: false}, customer: {isEditable: true}, status: {isEditable: false}, createDate: {isEditable: false}, modifyDate: {isEditable: false}};
      expect(NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, editForm).sort()).toEqual(["createDate", "id", "modifyDate", "status"]);

      /////////////////////////////////////////////////////////
      // a create form: those fields are not on it at all    //
      /////////////////////////////////////////////////////////
      expect(NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, {customer: {isEditable: true}}).sort()).toEqual(["createDate", "id", "modifyDate", "status"]);
      expect(NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, null).sort()).toEqual(["createDate", "id", "modifyDate", "status"]);

      ///////////////////////////////////////////////////////////////////////////////
      // a form adjuster turned status into an input: what was typed there is sent //
      ///////////////////////////////////////////////////////////////////////////////
      expect(NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, {...editForm, status: {isEditable: true}}).sort()).toEqual(["createDate", "id", "modifyDate"]);
   });

   it("still sends a field that only the form made read-only", () =>
   {
      /////////////////////////////////////////////////////////////////////////////////////
      // customer is editable in the table; a disabled input for it changes nothing here //
      /////////////////////////////////////////////////////////////////////////////////////
      const nonEditable = NonEditableFieldUtils.getNonEditableFieldNames(orderTable());
      expect(NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, {customer: {isEditable: false}})).not.toContain("customer");
   });
});


describe("what a copy starts from", () =>
{
   const source = new Map<string, any>(Object.entries({id: 7, customer: "Acme", notes: "fragile", status: "SHIPPED", date: "2026-01-02", createDate: "2026-01-01T00:00:00Z", modifyDate: "2026-01-03T00:00:00Z"}));

   it("is the values a person may set: no key, no dates of the source, no status", () =>
   {
      expect(NonEditableFieldUtils.getValuesForCopy(orderTable(), source)).toEqual({customer: "Acme", notes: "fragile", date: "2026-01-02"});
   });

   it("has no key even when the key is editable", () =>
   {
      const table = orderTable();
      table.fields.get("id").isEditable = true;
      expect("id" in NonEditableFieldUtils.getValuesForCopy(table, source)).toBe(false);
   });
});


describe("what a bulk edit offers", () =>
{
   const stepFields: any[] = [{name: "customer", isEditable: true}, {name: "status", isEditable: false}, {name: "notes", isEditable: true}];

   it("is not a field the backend listed as not editable", () =>
   {
      expect(NonEditableFieldUtils.getFieldsOfferedForBulkEdit(stepFields).map((field) => field.name)).toEqual(["customer", "notes"]);
   });

   it("is not a field that the table says is not editable, whatever the list says", () =>
   {
      const listedAsEditable: any[] = stepFields.map((field) => ({...field, isEditable: true}));
      expect(NonEditableFieldUtils.getFieldsOfferedForBulkEdit(listedAsEditable, orderTable()).map((field) => field.name)).toEqual(["customer", "notes"]);
   });

   it("keeps a field of which nothing says that it is not editable", () =>
   {
      const fields: any[] = [{name: "notInTheTable"}, {name: "customer", isEditable: true}];
      expect(NonEditableFieldUtils.getFieldsOfferedForBulkEdit(fields, orderTable()).map((field) => field.name)).toEqual(["notInTheTable", "customer"]);
      expect(NonEditableFieldUtils.getFieldsOfferedForBulkEdit(null)).toEqual([]);
   });
});


describe("a refused save that names a field", () =>
{
   it("gives the message for the field from the answer's fieldErrors", () =>
   {
      const error = refusedSave(400, {error: "Status cannot be changed.", code: "BAD_REQUEST", fieldErrors: [{field: "status", message: "Status cannot be changed."}]});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(error, orderTable())).toEqual({status: "Status cannot be changed."});
   });

   it("puts two messages for one field together, and leaves out a field the table does not have", () =>
   {
      const error = refusedSave(400, {error: "Bad", fieldErrors: [{field: "notes", message: "Too long."}, {field: "notes", message: "No tabs."}, {field: "nope", message: "What?"}]});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(error, orderTable())).toEqual({notes: "Too long. No tabs."});
   });

   it("finds the field by its label in the message of a legacy data route, for an update and for an insert", () =>
   {
      const table = orderTable();
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Status cannot be changed."}), table))
         .toEqual({status: "Status cannot be changed."});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error inserting Order: Status cannot be set."}), table))
         .toEqual({status: "Status cannot be set."});
   });

   it("finds the field in such a message whatever the status of the answer (older legacy routes answer 500)", () =>
   {
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(500, {error: "Error updating Order: Status cannot be changed."}), orderTable()))
         .toEqual({status: "Status cannot be changed."});
   });

   it("finds each field of a message that names several", () =>
   {
      const table = orderTable();
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Status cannot be changed. and Create Date cannot be changed."}), table))
         .toEqual({status: "Status cannot be changed.", createDate: "Create Date cannot be changed."});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Status cannot be changed., Create Date cannot be changed., and Modify Date cannot be changed."}), table))
         .toEqual({status: "Status cannot be changed.", createDate: "Create Date cannot be changed.", modifyDate: "Modify Date cannot be changed."});
   });

   it("does not take the end of a longer label for a shorter one", () =>
   {
      //////////////////////////////////////////////////////////////////////////
      // the table has a "Date" and a "Create Date": only the latter is named //
      //////////////////////////////////////////////////////////////////////////
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Create Date cannot be changed."}), orderTable()))
         .toEqual({createDate: "Create Date cannot be changed."});
   });

   it("gives the message to the field that is not editable, of two fields with one label", () =>
   {
      const table = orderTable();
      table.fields.set("aStatusTwin", {name: "aStatusTwin", label: "Status", isEditable: true});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Status cannot be changed."}), table))
         .toEqual({status: "Status cannot be changed."});
   });

   it("names no field for a message that is about none, or when there is no message or no table", () =>
   {
      const table = orderTable();
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Customer is required."}), table)).toEqual({});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "The Status cannot be changed. Really."}), table)).toEqual({});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave({message: "Network Error"}, table)).toEqual({});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave({status: 400}, table)).toEqual({});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(null, table)).toEqual({});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Status cannot be changed."}), null)).toEqual({});
   });
});
