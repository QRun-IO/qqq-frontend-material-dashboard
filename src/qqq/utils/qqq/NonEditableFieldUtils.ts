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

/////////////////////////////////////////////////////////////////////////////////////
// the dates a backend sets itself on every insert, whatever is sent: a copy never //
// had those of the record it was made from, so they are not named as not copied.  //
/////////////////////////////////////////////////////////////////////////////////////
const DATES_THE_BACKEND_SETS = ["createDate", "modifyDate"];

////////////////////////////////////////////////////////////////////////////////////
// what a copy of a record does not take from that record, because the fields are //
// not editable: the ones the copy cannot be saved without, and the others.       //
////////////////////////////////////////////////////////////////////////////////////
export type ValuesNotCopied = { needed: QFieldMetaData[], notCopied: QFieldMetaData[] };

/*******************************************************************************
 ** A field marked not editable (isEditable = false) is one a person may not
 ** set: the backend sets it, or nobody does.  A screen shows such a field
 ** read-only and never sends a value for it - a backend that holds a person's
 ** save to the field's isEditable refuses a save that tries to set one.
 **
 ** A record that would have to be given a value for such a field (a new one
 ** opened with that value, a child added under a parent it is joined to by such
 ** a field) cannot be made by a person: it is refused, with the reason, before
 ** anything is sent - rather than saved without the value.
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
    ** value and blank text are not such values.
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
         if (NonEditableFieldUtils.isNotEditable(field) && NonEditableFieldUtils.isAValueToCarry(givenValues[fieldName], field))
         {
            rs.push(field);
         }
      });
      return (rs);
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
    ** What is left out that way is not left out without a word: see
    ** getValuesNotCopied.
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
    ** The fields whose values a copy does not take from the record it is made from,
    ** because they are not editable - where that record has a value to take (not
    ** blank, not the field's own default), in the order of the table's fields:
    **
    ** - needed: the required ones.  A record cannot be saved without a value for a
    **   required field, and a person's copy cannot carry this one: the copy is
    **   refused (see getReasonCopyIsRefused).
    ** - notCopied: the others.  The copy can be saved, and its form says that it
    **   does not have these (see getNoticeOfValuesNotCopied).
    **
    ** Not the key, nor the dates a backend sets itself on every insert: a copy is a
    ** new record, and never had those of the record it was made from.
    *******************************************************************************/
   public static getValuesNotCopied(tableMetaData: QTableMetaData, recordValues: Map<string, any>): ValuesNotCopied
   {
      const rs: ValuesNotCopied = {needed: [], notCopied: []};
      tableMetaData?.fields?.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (fieldName == tableMetaData.primaryKeyField || DATES_THE_BACKEND_SETS.indexOf(fieldName) > -1)
         {
            return;
         }

         if (NonEditableFieldUtils.isNotEditable(field) && NonEditableFieldUtils.isAValueToCarry(recordValues?.get(fieldName), field))
         {
            (field.isRequired ? rs.needed : rs.notCopied).push(field);
         }
      });
      return (rs);
   }


   /*******************************************************************************
    ** Why a record cannot be copied - e.g., "Order Line cannot be copied: Order is
    ** not editable, and a copy cannot be saved without it." - or null if it can be.
    *******************************************************************************/
   public static getReasonCopyIsRefused(tableMetaData: QTableMetaData, recordValues: Map<string, any>): string
   {
      const fields = NonEditableFieldUtils.getValuesNotCopied(tableMetaData, recordValues).needed;
      if (fields.length == 0)
      {
         return (null);
      }

      return (`${tableMetaData.label ?? tableMetaData.name} cannot be copied: ${NonEditableFieldUtils.labelsOf(fields)} ${fields.length == 1 ? "is" : "are"} not editable, and a copy cannot be saved without ${fields.length == 1 ? "it" : "them"}.`);
   }


   /*******************************************************************************
    ** What the form of a copy says about the values it did not take from the record
    ** it is made from - e.g., "Not copied, because it is not editable: Status." -
    ** or null if there are none.
    *******************************************************************************/
   public static getNoticeOfValuesNotCopied(tableMetaData: QTableMetaData, recordValues: Map<string, any>): string
   {
      const fields = NonEditableFieldUtils.getValuesNotCopied(tableMetaData, recordValues).notCopied;
      if (fields.length == 0)
      {
         return (null);
      }

      return (`Not copied, because ${fields.length == 1 ? "it is" : "they are"} not editable: ${NonEditableFieldUtils.labelsOf(fields)}.`);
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
