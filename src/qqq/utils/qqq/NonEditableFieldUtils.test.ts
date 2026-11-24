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

   it("do not include a field whose meta data does not say whether it is editable: it is sent", () =>
   {
      //////////////////////////////////////////////////////////////////////////////////////
      // a backend that says nothing about a field (an older one) has not said that it is //
      // not editable: its value is sent with a save, as it was before there was a rule   //
      //////////////////////////////////////////////////////////////////////////////////////
      const table = orderTable();
      delete table.fields.get("notes").isEditable;
      table.fields.get("customer").isEditable = null;

      const nonEditable = NonEditableFieldUtils.getNonEditableFieldNames(table);
      expect(Array.from(nonEditable).sort()).toEqual(["createDate", "id", "modifyDate", "status"]);
      expect(NonEditableFieldUtils.isNotEditable(table.fields.get("notes"))).toBe(false);
      expect(NonEditableFieldUtils.isNotEditable(table.fields.get("status"))).toBe(true);
      expect(NonEditableFieldUtils.isNotEditable(undefined)).toBe(false);

      const sent = NonEditableFieldUtils.withoutValuesFor({id: 7, customer: "Acme", notes: "fragile", status: "SHIPPED"}, NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, {id: {isEditable: false}, notes: {}, customer: {}}));
      expect(sent).toEqual({customer: "Acme", notes: "fragile"});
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

   it("has the value of a field whose meta data does not say whether it is editable", () =>
   {
      const table = orderTable();
      delete table.fields.get("status").isEditable;
      expect(NonEditableFieldUtils.getValuesForCopy(table, source).status).toEqual("SHIPPED");
   });
});


/*******************************************************************************
 ** An order line: it belongs to an order, by a field that is not editable.
 *******************************************************************************/
function orderLineTable(orderIdMore: any = {}): any
{
   const fields = new Map<string, any>();
   const add = (name: string, label: string, isEditable: boolean, more: any = {}) => fields.set(name, {name, label, isEditable, type: "STRING", ...more});
   add("id", "Id", false);
   add("orderId", "Order", false, orderIdMore);
   add("sku", "SKU", true);
   add("state", "State", false, {defaultValue: "OPEN"});
   add("pickedBy", "Picked By", false);
   add("createDate", "Create Date", false);
   add("modifyDate", "Modify Date", false);
   return ({name: "orderLine", label: "Order Line", primaryKeyField: "id", fields});
}


describe("a create that is given a value for a field that is not editable", () =>
{
   it("is refused, with a reason that names the table and the field", () =>
   {
      //////////////////////////////////////////////////////////////////////////////////////
      // "add" under order 7: the new line is given the key of its order, which it cannot //
      // be sent with - so it is not created, rather than created without its order       //
      //////////////////////////////////////////////////////////////////////////////////////
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {orderId: 7}))
         .toEqual("Order Line cannot be created from here: Order is not editable.");
      expect(NonEditableFieldUtils.getFieldsACreateCannotBeGivenValuesFor(orderLineTable(), {orderId: 7, sku: "A-1"}).map((field) => field.name)).toEqual(["orderId"]);
   });

   it("is refused for a value from a link too, and names every such field, in the order of the table", () =>
   {
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {pickedBy: "sam", sku: "A-1", orderId: "7"}))
         .toEqual("Order Line cannot be created from here: Order, Picked By are not editable.");
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderTable(), {customer: "Globex", status: "SHIPPED"}))
         .toEqual("Order cannot be created from here: Status is not editable.");
   });

   it("is refused for a value that is zero or false, which is a value", () =>
   {
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {orderId: 0})).toEqual("Order Line cannot be created from here: Order is not editable.");
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {pickedBy: false})).toEqual("Order Line cannot be created from here: Picked By is not editable.");
   });

   it("is not refused for values a person may set, or when it is given none", () =>
   {
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {sku: "A-1"})).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {})).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), null)).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), undefined)).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(null, {orderId: 7})).toBeNull();
   });

   it("is not refused for no value, blank text or the default of the field: nothing has to be sent for those", () =>
   {
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {orderId: null, pickedBy: "", state: "OPEN"})).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {orderId: undefined, pickedBy: "  "})).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {state: "CLOSED"})).toEqual("Order Line cannot be created from here: State is not editable.");
   });

   it("is not refused for a field whose meta data does not say whether it is editable, or that the table does not have", () =>
   {
      const table = orderLineTable();
      delete table.fields.get("orderId").isEditable;
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(table, {orderId: 7, notAField: "x"})).toBeNull();
   });

   it("names a field without a label, and a table without one, by name", () =>
   {
      const table = orderLineTable();
      delete table.fields.get("orderId").label;
      delete table.label;
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(table, {orderId: 7})).toEqual("orderLine cannot be created from here: orderId is not editable.");
   });
});


describe("what a copy does not take from the record it is made from", () =>
{
   const line = (values: any) => new Map<string, any>(Object.entries({id: 11, orderId: 7, sku: "A-1", state: "OPEN", pickedBy: null, createDate: "2026-01-01T00:00:00Z", modifyDate: "2026-01-03T00:00:00Z", ...values}));

   it("is said on the form: the fields that are not editable and have a value, a link to a parent included", () =>
   {
      const table = orderLineTable();
      expect(NonEditableFieldUtils.getValuesForCopy(table, line({}))).toEqual({sku: "A-1"});
      expect(NonEditableFieldUtils.getNoticeOfValuesNotCopied(table, line({}))).toEqual("Not copied, because it is not editable: Order.");
      expect(NonEditableFieldUtils.getNoticeOfValuesNotCopied(table, line({state: "CLOSED", pickedBy: "sam"}))).toEqual("Not copied, because they are not editable: Order, State, Picked By.");
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(table, line({state: "CLOSED", pickedBy: "sam"}))).toBeNull();
   });

   it("is not the key or the dates the backend sets, nor a value that is blank or the default of the field", () =>
   {
      const table = orderLineTable();
      const values = NonEditableFieldUtils.getValuesNotCopied(table, line({orderId: null, pickedBy: " "}));
      expect(values).toEqual({needed: [], notCopied: []});
      expect(NonEditableFieldUtils.getNoticeOfValuesNotCopied(table, line({orderId: null}))).toBeNull();
      expect(NonEditableFieldUtils.getNoticeOfValuesNotCopied(orderTable(), new Map<string, any>(Object.entries({id: 7, customer: "Acme", status: "NEW", createDate: "2026-01-01T00:00:00Z"})))).toBeNull();
   });

   it("is not a field whose meta data does not say whether it is editable: that one is copied", () =>
   {
      const table = orderLineTable();
      delete table.fields.get("orderId").isEditable;
      expect(NonEditableFieldUtils.getValuesForCopy(table, line({}))).toEqual({orderId: 7, sku: "A-1"});
      expect(NonEditableFieldUtils.getNoticeOfValuesNotCopied(table, line({}))).toBeNull();
   });

   it("refuses the copy when a record cannot be saved without one of them: the field is required", () =>
   {
      const table = orderLineTable({isRequired: true});
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(table, line({})))
         .toEqual("Order Line cannot be copied: Order is not editable, and a copy cannot be saved without it.");
      expect(NonEditableFieldUtils.getValuesNotCopied(table, line({pickedBy: "sam"})).needed.map((field) => field.name)).toEqual(["orderId"]);
      expect(NonEditableFieldUtils.getValuesNotCopied(table, line({pickedBy: "sam"})).notCopied.map((field) => field.name)).toEqual(["pickedBy"]);

      table.fields.get("pickedBy").isRequired = true;
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(table, line({pickedBy: "sam"})))
         .toEqual("Order Line cannot be copied: Order, Picked By are not editable, and a copy cannot be saved without them.");
   });

   it("does not refuse the copy for a required field that has a default of its own, or no value to copy", () =>
   {
      const table = orderLineTable({isRequired: true});
      table.fields.get("state").isRequired = true;
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(table, line({orderId: null}))).toBeNull();
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(null, line({}))).toBeNull();
      expect(NonEditableFieldUtils.getValuesNotCopied(table, null)).toEqual({needed: [], notCopied: []});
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

   it("gives the message to both of two fields with one label that are not editable: it does not say which", () =>
   {
      const table = orderTable();
      table.fields.set("fulfilmentStatus", {name: "fulfilmentStatus", label: "Status", isEditable: false});
      table.fields.set("aStatusTwin", {name: "aStatusTwin", label: "Status", isEditable: true});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Status cannot be changed."}), table))
         .toEqual({status: "Status cannot be changed.", fulfilmentStatus: "Status cannot be changed."});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error inserting Order: Status cannot be set. and Create Date cannot be set."}), table))
         .toEqual({status: "Status cannot be set.", fulfilmentStatus: "Status cannot be set.", createDate: "Create Date cannot be set."});
   });

   it("gives the message to each field with the label when none of them is not editable", () =>
   {
      const table = orderTable();
      table.fields.set("otherNotes", {name: "otherNotes", label: "Notes", isEditable: true});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(refusedSave(400, {error: "Error updating Order: Notes cannot be changed."}), table))
         .toEqual({notes: "Notes cannot be changed.", otherNotes: "Notes cannot be changed."});
   });

   it("uses the names of the fieldErrors of the answer, not the labels, when it has them - also for two fields with one label", () =>
   {
      const table = orderTable();
      table.fields.set("fulfilmentStatus", {name: "fulfilmentStatus", label: "Status", isEditable: false});
      const error = refusedSave(400, {error: "Status cannot be changed.", fieldErrors: [{field: "fulfilmentStatus", message: "Status cannot be changed."}]});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(error, table)).toEqual({fulfilmentStatus: "Status cannot be changed."});

      //////////////////////////////////////////////////////////////////////////////////////////
      // and fieldErrors that name no field of the table: nothing by a field, no label lookup //
      //////////////////////////////////////////////////////////////////////////////////////////
      const forNoFieldHere = refusedSave(400, {error: "Error updating Order: Status cannot be changed.", fieldErrors: [{field: "nope", message: "Nope."}]});
      expect(NonEditableFieldUtils.getFieldErrorsFromRefusedSave(forNoFieldHere, table)).toEqual({});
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
