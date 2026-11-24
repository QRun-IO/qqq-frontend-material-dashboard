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

import {QFieldMetaData} from "@qrunio/qqq-frontend-core/lib/model/metaData/QFieldMetaData";
import {QFieldType} from "@qrunio/qqq-frontend-core/lib/model/metaData/QFieldType";
import {QTableMetaData} from "@qrunio/qqq-frontend-core/lib/model/metaData/QTableMetaData";

//////////////////////////////////////////////////////////////////////////////////////
// what a refused save said about fields: the name of a field -> the message for it //
//////////////////////////////////////////////////////////////////////////////////////
export type FieldErrors = { [fieldName: string]: string };

/////////////////////////////////////////////////////////////////////////////////////////
// how the backend ends the message for a field that is not editable, in an update and //
// in an insert.  the legacy data routes give these only inside the error message, as  //
// "Error updating <Table>: <Field label> cannot be changed."                          //
/////////////////////////////////////////////////////////////////////////////////////////
const NOT_EDITABLE_MESSAGE_ENDINGS = ["cannot be changed.", "cannot be set."];

////////////////////////////////////////////////////////////////////////////////////////
// what may come before a field's message in an error message that joins several ones //
////////////////////////////////////////////////////////////////////////////////////////
const MESSAGE_BOUNDARY = /(^|: |, | and )$/;

///////////////////////////////////////////////////////////////////////////////////////
// the dates a backend sets itself on every insert, whatever is sent: a copy never   //
// had those of the record it was made from, so it is not refused for them.  the     //
// meta data does not say which fields those are, so they are known by the names     //
// that QQQ gives them.                                                              //
///////////////////////////////////////////////////////////////////////////////////////
const DATES_THE_BACKEND_SETS = ["createDate", "modifyDate"];

/*******************************************************************************
 ** A field marked not editable (isEditable = false) is one a person may not
 ** set: the backend sets it, or nobody does.  A screen shows such a field
 ** read-only and never sends a value for it - a backend that holds a person's
 ** save to the field's isEditable refuses a save that tries to set one.
 **
 ** A record that would have to be given a value for such a field (a new one
 ** opened with that value, a child added under a parent it is joined to by such
 ** a field, a copy of a record that has one) cannot be made by a person: it is
 ** refused, with the reason, before anything is sent - rather than saved without
 ** the value.  The same goes for a save of a form in which something other than
 ** the person (a form adjuster, a field rule, a widget) changed such a field.
 **
 ** The primary key is not held to any of this when a record is created: a
 ** backend does not hold it to the rule, so a new record that is given its key
 ** is sent with it.
 **
 ** These are the decisions about such fields, kept apart from the screens so
 ** they can be tested without one.
 *******************************************************************************/
class NonEditableFieldUtils
{

   /*******************************************************************************
    ** Is a field one that a person may not set?  Only if its meta data says so: a
    ** backend whose meta data says nothing about it (an older one) has not said
    ** "not editable", and the field is sent as it always was.
    *******************************************************************************/
   public static isNotEditable(field: { isEditable?: boolean }): boolean
   {
      return (field?.isEditable === false);
   }


   /*******************************************************************************
    ** The names of the fields of a table that a person may not set.
    *******************************************************************************/
   public static getNonEditableFieldNames(tableMetaData: QTableMetaData): Set<string>
   {
      const rs = new Set<string>();
      tableMetaData?.fields?.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (NonEditableFieldUtils.isNotEditable(field))
         {
            rs.add(fieldName);
         }
      });
      return (rs);
   }


   /*******************************************************************************
    ** Is a value one that a record would have to be sent with, for a field?  Not
    ** no value, not blank text, and not the field's own default - which a backend
    ** applies itself, so nothing needs to be sent for the record to have it.
    *******************************************************************************/
   private static isAValueToCarry(value: any, field: QFieldMetaData): boolean
   {
      if (value === null || value === undefined || String(value).trim() === "")
      {
         return (false);
      }

      const defaultValue: any = field?.defaultValue;
      return (defaultValue === null || defaultValue === undefined || String(value) !== String(defaultValue));
   }


   /*******************************************************************************
    ** The fields of a table that are not editable, out of the ones a new record is
    ** given a value for - by the link that opened its form (defaultValues), or by
    ** the record it is added under (the key of its parent, values copied from the
    ** parent).  In the order of the table's fields.
    **
    ** A person's create cannot carry those values, so a create that is given one
    ** is refused (see getReasonCreateIsRefused).  The field's own default, no
    ** value and blank text are not such values.  Nor is a value for the primary
    ** key, which a new record is sent with (see isSentWithANewRecord).
    *******************************************************************************/
   public static getFieldsACreateCannotBeGivenValuesFor(tableMetaData: QTableMetaData, givenValues: { [fieldName: string]: any }): QFieldMetaData[]
   {
      const rs: QFieldMetaData[] = [];
      if (!givenValues)
      {
         return (rs);
      }

      tableMetaData?.fields?.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (NonEditableFieldUtils.isNotEditable(field) && fieldName != tableMetaData.primaryKeyField && NonEditableFieldUtils.isAValueToCarry(givenValues[fieldName], field))
         {
            rs.push(field);
         }
      });
      return (rs);
   }


   /*******************************************************************************
    ** Is a field one whose value a new record is sent with, although it is not
    ** editable?  Only the primary key: a backend does not hold the key to the rule
    ** (it names the record), so a create that is given its key carries it.
    *******************************************************************************/
   public static isSentWithANewRecord(tableMetaData: QTableMetaData, fieldName: string): boolean
   {
      return (!!fieldName && fieldName == tableMetaData?.primaryKeyField);
   }


   /*******************************************************************************
    ** Why a new record of a table cannot be created with the values it is given -
    ** e.g., "Order Line cannot be created from here: Order is not editable." - or
    ** null if it can be.
    **
    ** The one sentence for every place that makes such a create or offers it: the
    ** form (which shows it in place of its inputs, and saves nothing), and the
    ** "add" of a child record list (which is not offered, with this as the reason).
    *******************************************************************************/
   public static getReasonCreateIsRefused(tableMetaData: QTableMetaData, givenValues: { [fieldName: string]: any }): string
   {
      const fields = NonEditableFieldUtils.getFieldsACreateCannotBeGivenValuesFor(tableMetaData, givenValues);
      if (fields.length == 0)
      {
         return (null);
      }

      return (`${tableMetaData.label ?? tableMetaData.name} cannot be created from here: ${NonEditableFieldUtils.labelsOf(fields)} ${fields.length == 1 ? "is" : "are"} not editable.`);
   }


   /*******************************************************************************
    ** The labels of some fields, as they are named in a sentence.
    *******************************************************************************/
   private static labelsOf(fields: QFieldMetaData[]): string
   {
      return (fields.map((field) => field.label ?? field.name).join(", "));
   }


   /*******************************************************************************
    ** A copy of a set of values, without the ones for the named fields - e.g., the
    ** values of a record without those of the fields a person may not set.
    **
    ** A field in keepFieldNames stays, whatever fieldNames says (e.g., the primary
    ** key of a child record, which says which record its values are for).
    *******************************************************************************/
   public static withoutValuesFor(values: { [fieldName: string]: any }, fieldNames: Iterable<string>, keepFieldNames: string[] = []): { [fieldName: string]: any }
   {
      const rs = {...(values ?? {})};
      for (let fieldName of Array.from(fieldNames ?? []))
      {
         if (keepFieldNames.indexOf(fieldName) == -1)
         {
            delete rs[fieldName];
         }
      }
      return (rs);
   }


   /*******************************************************************************
    ** The values a copy of a record starts from: the ones a person may set.  Not
    ** the primary key, and not a field that is not editable (a create date, a
    ** status the backend decides, ...) - the new record gets its own.
    **
    ** No value is left out that way without a word: a copy of a record that has a
    ** value to leave out is refused (see getReasonCopyIsRefused).
    *******************************************************************************/
   public static getValuesForCopy(tableMetaData: QTableMetaData, recordValues: Map<string, any>): { [fieldName: string]: any }
   {
      const rs: { [fieldName: string]: any } = {};
      tableMetaData.fields.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (fieldName != tableMetaData.primaryKeyField && !NonEditableFieldUtils.isNotEditable(field))
         {
            rs[fieldName] = recordValues.get(fieldName);
         }
      });
      return (rs);
   }


   /*******************************************************************************
    ** The fields whose values a copy would leave out, because they are not
    ** editable, where the record it is made from has a value to leave out (not
    ** blank, not the field's own default) - in the order of the table's fields.
    **
    ** A copy that has one is refused (see getReasonCopyIsRefused): the new record
    ** would be saved without what the original has - e.g., without the record it
    ** belongs to - whether the field is required or not.
    **
    ** Not the key, nor the dates a backend sets itself on every insert: a copy is a
    ** new record, and never had those of the record it was made from.
    *******************************************************************************/
   public static getFieldsACopyWouldLeaveOut(tableMetaData: QTableMetaData, recordValues: Map<string, any>): QFieldMetaData[]
   {
      const rs: QFieldMetaData[] = [];
      tableMetaData?.fields?.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (fieldName == tableMetaData.primaryKeyField || DATES_THE_BACKEND_SETS.indexOf(fieldName) > -1)
         {
            return;
         }

         if (NonEditableFieldUtils.isNotEditable(field) && NonEditableFieldUtils.isAValueToCarry(recordValues?.get(fieldName), field))
         {
            rs.push(field);
         }
      });
      return (rs);
   }


   /*******************************************************************************
    ** Why a record cannot be copied - e.g., "Order Line cannot be copied: Order is
    ** not editable, and a copy would be saved without it." - or null if it can be.
    *******************************************************************************/
   public static getReasonCopyIsRefused(tableMetaData: QTableMetaData, recordValues: Map<string, any>): string
   {
      const fields = NonEditableFieldUtils.getFieldsACopyWouldLeaveOut(tableMetaData, recordValues);
      if (fields.length == 0)
      {
         return (null);
      }

      return (`${tableMetaData.label ?? tableMetaData.name} cannot be copied: ${NonEditableFieldUtils.labelsOf(fields)} ${fields.length == 1 ? "is" : "are"} not editable, and a copy would be saved without ${fields.length == 1 ? "it" : "them"}.`);
   }


   /*******************************************************************************
    ** What the form of a copy says about the files it does not take from the record
    ** it is made from - e.g., "Not copied: Attachment. A copy does not have the
    ** file of the record it is made from." - or null if that record has none.
    **
    ** A form holds a stored file as the address it is read from, not as the file,
    ** so it has no file to send with the new record.
    *******************************************************************************/
   public static getNoticeOfFilesNotCopied(tableMetaData: QTableMetaData, recordValues: Map<string, any>): string
   {
      const fields: QFieldMetaData[] = [];
      tableMetaData?.fields?.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         const value = recordValues?.get(fieldName);
         if (field.type == QFieldType.BLOB && !NonEditableFieldUtils.isNotEditable(field) && value !== null && value !== undefined && value !== "")
         {
            fields.push(field);
         }
      });

      if (fields.length == 0)
      {
         return (null);
      }

      return (`Not copied: ${NonEditableFieldUtils.labelsOf(fields)}. A copy does not have the ${fields.length == 1 ? "file" : "files"} of the record it is made from.`);
   }


   /*******************************************************************************
    ** Are two values of a field the same value, however they are written?  No
    ** value and blank text are; a number in a number field is, written as text or
    ** with other zeros ("5.00" and 5); text is, whatever its line endings; a
    ** date-time is, to the minute a form holds it to; JSON is, whatever the order
    ** of its keys and its white space.
    **
    ** So that something that hands a form the stored value back, written another
    ** way, has not changed it.
    *******************************************************************************/
   public static isSameValue(a: any, b: any, field?: QFieldMetaData): boolean
   {
      const isBlank = (value: any) => value === null || value === undefined || value === "";
      if (isBlank(a) || isBlank(b))
      {
         return (isBlank(a) && isBlank(b));
      }

      const textOfA = String(a).replace(/\r\n/g, "\n");
      const textOfB = String(b).replace(/\r\n/g, "\n");
      if (textOfA === textOfB)
      {
         return (true);
      }

      const isNumberField = field?.type == QFieldType.INTEGER || field?.type == QFieldType.LONG || field?.type == QFieldType.DECIMAL;
      const isNumber = (text: string) => text.trim() !== "" && isFinite(Number(text));
      if (isNumberField && isNumber(textOfA) && isNumber(textOfB))
      {
         return (Number(textOfA) === Number(textOfB));
      }

      if (field?.type == QFieldType.DATE_TIME)
      {
         const minuteOfA = Math.floor(Date.parse(textOfA) / 60000);
         const minuteOfB = Math.floor(Date.parse(textOfB) / 60000);
         return (!isNaN(minuteOfA) && minuteOfA === minuteOfB);
      }

      if (/^\s*[{\[]/.test(textOfA) && /^\s*[{\[]/.test(textOfB))
      {
         try
         {
            return (NonEditableFieldUtils.canonicalJSON(JSON.parse(textOfA)) === NonEditableFieldUtils.canonicalJSON(JSON.parse(textOfB)));
         }
         catch (e)
         {
            return (false);
         }
      }

      return (false);
   }


   /*******************************************************************************
    ** A value as JSON with the keys of its objects in order.
    *******************************************************************************/
   private static canonicalJSON(value: any): string
   {
      if (Array.isArray(value))
      {
         return (`[${value.map((element) => NonEditableFieldUtils.canonicalJSON(element)).join(",")}]`);
      }

      if (value !== null && typeof value === "object")
      {
         return (`{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${NonEditableFieldUtils.canonicalJSON(value[key])}`).join(",")}}`);
      }

      return (JSON.stringify(value));
   }


   /*******************************************************************************
    ** The fields that are not editable and that a form changed: of the fields the
    ** form does not send (see getFieldNamesNotToSend), the ones whose value in the
    ** form is no longer the one the form started with - before a form adjuster, a
    ** field rule or a widget touched it.  A person cannot have changed such a
    ** field (the form has no input for it), so what changed it meant the new value
    ** to be stored - and it cannot be: the form does not send it.
    **
    ** A save of a form that has one is refused (see getReasonSaveIsRefused),
    ** rather than reported as a success without the value.
    **
    ** For a new record: not the primary key, which is sent; and a value that is
    ** the field's own default has not changed anything (the backend applies it).
    *******************************************************************************/
   public static getFieldsTheFormChanged(tableMetaData: QTableMetaData, fieldNamesNotToSend: string[], valuesAtStart: { [fieldName: string]: any }, values: { [fieldName: string]: any }, isNewRecord: boolean): QFieldMetaData[]
   {
      const rs: QFieldMetaData[] = [];
      for (let fieldName of (fieldNamesNotToSend ?? []))
      {
         const field = tableMetaData?.fields?.get(fieldName);
         if (!field || (isNewRecord && NonEditableFieldUtils.isSentWithANewRecord(tableMetaData, fieldName)))
         {
            continue;
         }

         const valueAtStart = valuesAtStart?.[fieldName];
         const value = values?.[fieldName];
         if (NonEditableFieldUtils.isSameValue(value, valueAtStart, field))
         {
            continue;
         }

         if (isNewRecord && !NonEditableFieldUtils.isAValueToCarry(valueAtStart, field) && !NonEditableFieldUtils.isAValueToCarry(value, field))
         {
            continue;
         }

         rs.push(field);
      }
      return (rs);
   }


   /*******************************************************************************
    ** Why a form cannot be saved - e.g., "Order cannot be saved: Status is not
    ** editable, and this form changed it." - or null if it can be.
    *******************************************************************************/
   public static getReasonSaveIsRefused(tableMetaData: QTableMetaData, fieldNamesNotToSend: string[], valuesAtStart: { [fieldName: string]: any }, values: { [fieldName: string]: any }, isNewRecord: boolean): string
   {
      const fields = NonEditableFieldUtils.getFieldsTheFormChanged(tableMetaData, fieldNamesNotToSend, valuesAtStart, values, isNewRecord);
      if (fields.length == 0)
      {
         return (null);
      }

      return (`${tableMetaData.label ?? tableMetaData.name} cannot be saved: ${NonEditableFieldUtils.labelsOf(fields)} ${fields.length == 1 ? "is" : "are"} not editable, and this form changed ${fields.length == 1 ? "it" : "them"}.`);
   }


   /*******************************************************************************
    ** Is a date-time that a person did not change left out of what a save sends?
    **
    ** A form holds a date-time to the minute, so an update that sent an untouched
    ** one back would take its seconds away: it is left out, and stays as it is
    ** stored.  A new record (a create, a copy) has nothing stored: left out, the
    ** value would be lost - so it is sent, to the minute.
    *******************************************************************************/
   public static isUnchangedDateTimeLeftOut(isNewRecord: boolean): boolean
   {
      return (!isNewRecord);
   }


   /*******************************************************************************
    ** Of the fields a table says are not editable, the ones a form must not send.
    **
    ** That is all of them, but for a field that the form is - despite the table -
    ** offering as an input right now (a form adjuster can turn a field editable):
    ** what a person was allowed to type is sent, and it is the backend that
    ** answers for it, rather than the value being dropped without a word.
    *******************************************************************************/
   public static getFieldNamesNotToSend(nonEditableFieldNames: Set<string>, formFields: { [fieldName: string]: { isEditable?: boolean } }): string[]
   {
      return (Array.from(nonEditableFieldNames ?? []).filter((fieldName) => !formFields?.[fieldName]?.isEditable));
   }


   /*******************************************************************************
    ** The fields a bulk edit offers, out of the ones the backend listed for it:
    ** not one that is marked not editable - there, or in the table.
    *******************************************************************************/
   public static getFieldsOfferedForBulkEdit(fields: QFieldMetaData[], tableMetaData?: QTableMetaData): QFieldMetaData[]
   {
      return ((fields ?? []).filter((field) => !NonEditableFieldUtils.isNotEditable(field) && !NonEditableFieldUtils.isNotEditable(tableMetaData?.fields?.get(field.name))));
   }


   /*******************************************************************************
    ** What a refused save said about fields, to be shown by them.
    **
    ** A backend that names the fields does so in the "fieldErrors" of its answer
    ** (a list of {field, message}).  The legacy data routes do not: for a field
    ** that is not editable they answer with only an error message, in which the
    ** field is named by its label ("... Status cannot be changed.") - so for those,
    ** the message for a field is looked for by the labels of the table's fields.
    ** (Whatever the status of the answer: the routes of a backend that refuses such
    ** a save itself answer 400, older ones answer 500 for any record's error.)
    **
    ** Returns an empty object when the answer names no field of the table.
    *******************************************************************************/
   public static getFieldErrorsFromRefusedSave(error: any, tableMetaData: QTableMetaData): FieldErrors
   {
      const rs: FieldErrors = {};
      if (!error || !tableMetaData?.fields)
      {
         return (rs);
      }

      ////////////////////////////////////////////////
      // the answer names the fields: use its names //
      ////////////////////////////////////////////////
      const fieldErrors = error.errorObject?.response?.data?.fieldErrors;
      if (Array.isArray(fieldErrors) && fieldErrors.length > 0)
      {
         for (let fieldError of fieldErrors)
         {
            if (fieldError?.field && fieldError?.message && tableMetaData.fields.has(fieldError.field))
            {
               rs[fieldError.field] = rs[fieldError.field] ? `${rs[fieldError.field]} ${fieldError.message}` : fieldError.message;
            }
         }
         return (rs);
      }

      ///////////////////////////////////////////////////////////////////////////////////////////
      // else, look in the answer's message for the fields, by their labels.  longest label    //
      // first, and a message that was found is taken out of what is left to be looked through //
      // - so "Date cannot be changed." is not found in "Create Date cannot be changed.".      //
      //                                                                                       //
      // the message does not say which of two fields with one label it is about: it is shown  //
      // by each of them that is not editable (by each of them, if none is - a form adjuster   //
      // can change that), rather than by the one that happens to come first in the table.     //
      ///////////////////////////////////////////////////////////////////////////////////////////
      if (typeof error.message !== "string")
      {
         return (rs);
      }

      const fieldsByLabel = new Map<string, QFieldMetaData[]>();
      tableMetaData.fields.forEach((field: QFieldMetaData) =>
      {
         if (field.label)
         {
            fieldsByLabel.set(field.label, [...(fieldsByLabel.get(field.label) ?? []), field]);
         }
      });

      let message: string = error.message;
      for (let label of Array.from(fieldsByLabel.keys()).sort((a, b) => b.length - a.length))
      {
         const fieldsWithLabel = fieldsByLabel.get(label);
         const notEditableFieldsWithLabel = fieldsWithLabel.filter((field) => NonEditableFieldUtils.isNotEditable(field));
         const fieldsTheMessageIsFor = notEditableFieldsWithLabel.length > 0 ? notEditableFieldsWithLabel : fieldsWithLabel;

         for (let ending of NOT_EDITABLE_MESSAGE_ENDINGS)
         {
            const fieldMessage = `${label} ${ending}`;
            const index = NonEditableFieldUtils.indexOfFieldMessage(message, fieldMessage);
            if (index > -1)
            {
               for (let field of fieldsTheMessageIsFor)
               {
                  rs[field.name] = rs[field.name] ?? fieldMessage;
               }
               message = message.substring(0, index) + "\u0000".repeat(fieldMessage.length) + message.substring(index + fieldMessage.length);
            }
         }
      }

      return (rs);
   }


   /*******************************************************************************
    ** Where in an error message the message for one field starts: at the start of
    ** the message, or after what joins one message to the next.  -1 if nowhere.
    *******************************************************************************/
   private static indexOfFieldMessage(message: string, fieldMessage: string): number
   {
      let index = message.indexOf(fieldMessage);
      while (index > -1)
      {
         if (MESSAGE_BOUNDARY.test(message.substring(0, index)))
         {
            return (index);
         }
         index = message.indexOf(fieldMessage, index + 1);
      }
      return (-1);
   }

}

export default NonEditableFieldUtils;
