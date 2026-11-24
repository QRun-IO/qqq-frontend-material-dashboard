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

   it("is not refused for its key: a backend takes the key of a new record from a person, so it is sent", () =>
   {
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {id: 7})).toBeNull();
      expect(NonEditableFieldUtils.getReasonCreateIsRefused(orderLineTable(), {id: 7, orderId: 7})).toEqual("Order Line cannot be created from here: Order is not editable.");
      expect(NonEditableFieldUtils.isSentWithANewRecord(orderLineTable(), "id")).toBe(true);
      expect(NonEditableFieldUtils.isSentWithANewRecord(orderLineTable(), "orderId")).toBe(false);
      expect(NonEditableFieldUtils.isSentWithANewRecord(null, "id")).toBe(false);
      expect(NonEditableFieldUtils.isSentWithANewRecord(orderLineTable(), undefined)).toBe(false);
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


describe("a copy of a record that has a value for a field that is not editable", () =>
{
   const line = (values: any) => new Map<string, any>(Object.entries({id: 11, orderId: 7, sku: "A-1", state: "OPEN", pickedBy: null, createDate: "2026-01-01T00:00:00Z", modifyDate: "2026-01-03T00:00:00Z", ...values}));

   it("is refused, with a reason that names the field - whether the field is required or not", () =>
   {
      //////////////////////////////////////////////////////////////////////////////////////////
      // a line belongs to its order by a field that is not editable and not required: a copy //
      // would be stored without its order - so there is no copy, rather than that one        //
      //////////////////////////////////////////////////////////////////////////////////////////
      expect(NonEditableFieldUtils.getValuesForCopy(orderLineTable(), line({}))).toEqual({sku: "A-1"});
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), line({})))
         .toEqual("Order Line cannot be copied: Order is not editable, and a copy would be saved without it.");
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable({isRequired: true}), line({})))
         .toEqual("Order Line cannot be copied: Order is not editable, and a copy would be saved without it.");
   });

   it("names every such field, in the order of the table", () =>
   {
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), line({state: "CLOSED", pickedBy: "sam"})))
         .toEqual("Order Line cannot be copied: Order, State, Picked By are not editable, and a copy would be saved without them.");
      expect(NonEditableFieldUtils.getFieldsACopyWouldLeaveOut(orderLineTable(), line({pickedBy: "sam"})).map((field) => field.name)).toEqual(["orderId", "pickedBy"]);
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderTable(), new Map<string, any>(Object.entries({id: 7, customer: "Acme", status: "SHIPPED"}))))
         .toEqual("Order cannot be copied: Status is not editable, and a copy would be saved without it.");
   });

   it("is refused for a value that is zero or false, which is a value", () =>
   {
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), line({orderId: 0}))).toEqual("Order Line cannot be copied: Order is not editable, and a copy would be saved without it.");
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), line({orderId: null, pickedBy: false}))).toEqual("Order Line cannot be copied: Picked By is not editable, and a copy would be saved without it.");
   });

   it("still works when those fields are all blank, or hold the default of the field", () =>
   {
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), line({orderId: null, pickedBy: " ", state: "OPEN"}))).toBeNull();
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), line({orderId: "", state: null}))).toBeNull();
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderTable(), new Map<string, any>(Object.entries({id: 7, customer: "Acme", status: "NEW", createDate: "2026-01-01T00:00:00Z"})))).toBeNull();
      expect(NonEditableFieldUtils.getFieldsACopyWouldLeaveOut(orderLineTable(), line({orderId: null}))).toEqual([]);
   });

   it("is not refused for the key or the dates a backend sets itself: a new record never has those from another", () =>
   {
      const values = line({orderId: null});
      expect(values.get("id")).toEqual(11);
      expect(values.get("createDate")).toBeTruthy();
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(orderLineTable(), values)).toBeNull();
   });

   it("is not refused for a field whose meta data does not say whether it is editable: that one is copied", () =>
   {
      const table = orderLineTable();
      delete table.fields.get("orderId").isEditable;
      expect(NonEditableFieldUtils.getValuesForCopy(table, line({}))).toEqual({orderId: 7, sku: "A-1"});
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(table, line({}))).toBeNull();
   });

   it("is not refused when there is no table or no record", () =>
   {
      expect(NonEditableFieldUtils.getReasonCopyIsRefused(null, line({}))).toBeNull();
      expect(NonEditableFieldUtils.getFieldsACopyWouldLeaveOut(orderLineTable(), null)).toEqual([]);
   });
});


describe("the files a copy does not have", () =>
{
   const table = () =>
   {
      const rs = orderLineTable();
      rs.fields.set("label", {name: "label", label: "Label", isEditable: true, type: "BLOB"});
      rs.fields.set("scan", {name: "scan", label: "Scan", isEditable: true, type: "BLOB"});
      return (rs);
   };

   it("are named on the form of the copy: a form holds where a stored file is read from, not the file", () =>
   {
      expect(NonEditableFieldUtils.getNoticeOfFilesNotCopied(table(), new Map<string, any>(Object.entries({id: 11, sku: "A-1", label: "/data/orderLine/11/label/label.pdf"}))))
         .toEqual("Not copied: Label. A copy does not have the file of the record it is made from.");
      expect(NonEditableFieldUtils.getNoticeOfFilesNotCopied(table(), new Map<string, any>(Object.entries({id: 11, label: "/a.pdf", scan: "/b.png"}))))
         .toEqual("Not copied: Label, Scan. A copy does not have the files of the record it is made from.");
   });

   it("are none when the record has no file, or when the field is not a file", () =>
   {
      expect(NonEditableFieldUtils.getNoticeOfFilesNotCopied(table(), new Map<string, any>(Object.entries({id: 11, sku: "A-1", label: null, scan: ""})))).toBeNull();
      expect(NonEditableFieldUtils.getNoticeOfFilesNotCopied(orderLineTable(), new Map<string, any>(Object.entries({id: 11, sku: "A-1"})))).toBeNull();
      expect(NonEditableFieldUtils.getNoticeOfFilesNotCopied(null, null)).toBeNull();
   });
});


describe("a field that is not editable and that the form changed", () =>
{
   const notSent = ["id", "status", "createDate", "modifyDate"];
   const atStart = {id: 7, customer: "Acme", notes: "fragile", status: "SHIPPED", createDate: "2026-01-01T10:00", modifyDate: "2026-01-03T10:00"};
   const reason = (values: any, start: any = atStart, isNewRecord = false, names = notSent) => NonEditableFieldUtils.getReasonSaveIsRefused(orderTable(), names, start, values, isNewRecord);

   it("refuses the save, with a reason that names it: the form does not send it, so it would not be stored", () =>
   {
      ////////////////////////////////////////////////////////////////////////////////////
      // a form adjuster, a field rule or a widget set the status: a person cannot have //
      ////////////////////////////////////////////////////////////////////////////////////
      expect(reason({...atStart, status: "RUSH"})).toEqual("Order cannot be saved: Status is not editable, and this form changed it.");
      expect(reason({...atStart, status: ""})).toEqual("Order cannot be saved: Status is not editable, and this form changed it.");
      expect(reason({...atStart, status: null, createDate: "2026-02-02T10:00"})).toEqual("Order cannot be saved: Status, Create Date are not editable, and this form changed them.");
   });

   it("does not refuse a save in which only fields a person may set changed, or nothing did", () =>
   {
      expect(reason({...atStart})).toBeNull();
      expect(reason({...atStart, customer: "Globex", notes: null})).toBeNull();
      expect(reason(atStart, atStart, false, [])).toBeNull();
      expect(reason(atStart, atStart, false, null)).toBeNull();
   });

   it("does not refuse a save for a field the form offers as an input now: that one is sent", () =>
   {
      const nonEditable = NonEditableFieldUtils.getNonEditableFieldNames(orderTable());
      const names = NonEditableFieldUtils.getFieldNamesNotToSend(nonEditable, {status: {isEditable: true}});
      expect(reason({...atStart, status: "RUSH"}, atStart, false, names)).toBeNull();
   });

   it("does not take the same value, written another way, for a change", () =>
   {
      expect(reason({...atStart, notes: "fragile", status: "SHIPPED"})).toBeNull();
      expect(reason({...atStart, id: "7"})).toBeNull();
      expect(reason({...atStart, status: undefined}, {...atStart, status: null})).toBeNull();
      expect(reason({...atStart, status: ""}, {...atStart, status: undefined})).toBeNull();
   });

   it("for a new record, does not refuse for the key, which is sent, or for the default of the field, which the backend applies", () =>
   {
      expect(reason({customer: "Globex", id: 99}, {customer: "Globex"}, true)).toBeNull();
      expect(reason({customer: "Globex", status: "NEW"}, {customer: "Globex"}, true)).toBeNull();
      expect(reason({customer: "Globex", status: "RUSH"}, {customer: "Globex"}, true)).toEqual("Order cannot be saved: Status is not editable, and this form changed it.");

      //////////////////////////////////////////////////////////////////////////
      // for a stored record neither holds: its key and its status are stored //
      //////////////////////////////////////////////////////////////////////////
      expect(reason({...atStart, id: 99})).toEqual("Order cannot be saved: Id is not editable, and this form changed it.");
      expect(reason({...atStart, status: "NEW"})).toEqual("Order cannot be saved: Status is not editable, and this form changed it.");
   });
});


describe("the same value, however it is written", () =>
{
   const field = (type: string): any => ({name: "f", label: "F", type});

   it("is no value and blank text", () =>
   {
      expect(NonEditableFieldUtils.isSameValue(null, "")).toBe(true);
      expect(NonEditableFieldUtils.isSameValue(undefined, null)).toBe(true);
      expect(NonEditableFieldUtils.isSameValue("", "x")).toBe(false);
      expect(NonEditableFieldUtils.isSameValue(0, null)).toBe(false);
      expect(NonEditableFieldUtils.isSameValue(false, "")).toBe(false);
   });

   it("is a number in a number field, with other zeros or as text - but text in a text field is what it is", () =>
   {
      expect(NonEditableFieldUtils.isSameValue("5.00", 5, field("DECIMAL"))).toBe(true);
      expect(NonEditableFieldUtils.isSameValue("7", 7, field("INTEGER"))).toBe(true);
      expect(NonEditableFieldUtils.isSameValue("5.01", 5, field("DECIMAL"))).toBe(false);
      expect(NonEditableFieldUtils.isSameValue("007", "7", field("STRING"))).toBe(false);
      expect(NonEditableFieldUtils.isSameValue(true, "true", field("BOOLEAN"))).toBe(true);
   });

   it("is text whatever its line endings", () =>
   {
      expect(NonEditableFieldUtils.isSameValue("a\r\nb", "a\nb", field("TEXT"))).toBe(true);
      expect(NonEditableFieldUtils.isSameValue("a\nb", "a b", field("TEXT"))).toBe(false);
   });

   it("is a date-time to the minute", () =>
   {
      expect(NonEditableFieldUtils.isSameValue("2026-01-01T10:00", "2026-01-01T10:00:45", field("DATE_TIME"))).toBe(true);
      expect(NonEditableFieldUtils.isSameValue("2026-01-01T10:00", "2026-01-01T10:01", field("DATE_TIME"))).toBe(false);
      expect(NonEditableFieldUtils.isSameValue("2026-01-01T10:00", "not a date", field("DATE_TIME"))).toBe(false);
   });

   it("is JSON whatever the order of its keys and its white space", () =>
   {
      expect(NonEditableFieldUtils.isSameValue("{\"a\":1,\"b\":[1,{\"c\":2,\"d\":null}]}", "{ \"b\": [1, {\"d\": null, \"c\": 2}], \"a\": 1 }", field("TEXT"))).toBe(true);
      expect(NonEditableFieldUtils.isSameValue("{\"a\":1}", "{\"a\":2}", field("TEXT"))).toBe(false);
      expect(NonEditableFieldUtils.isSameValue("[1,2]", "[2,1]", field("TEXT"))).toBe(false);
      expect(NonEditableFieldUtils.isSameValue("{not json", "{not json either", field("TEXT"))).toBe(false);
   });
});


describe("a date-time that a person did not change", () =>
{
   it("is left out of an update, where the stored value stays - and sent with a new record, which has none", () =>
   {
      expect(NonEditableFieldUtils.isUnchangedDateTimeLeftOut(false)).toBe(true);
      expect(NonEditableFieldUtils.isUnchangedDateTimeLeftOut(true)).toBe(false);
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
