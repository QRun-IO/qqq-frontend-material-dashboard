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

/*******************************************************************************
 ** A field marked not editable (isEditable = false) is one a person may not
 ** set: the backend sets it, or nobody does.  A screen shows such a field
 ** read-only and never sends a value for it - a backend that holds a person's
 ** save to the field's isEditable refuses a save that tries to set one.
 **
 ** These are the decisions about such fields, kept apart from the screens so
 ** they can be tested without one.
 *******************************************************************************/
class NonEditableFieldUtils
{

   /*******************************************************************************
    ** The names of the fields of a table that a person may not set.
    *******************************************************************************/
   public static getNonEditableFieldNames(tableMetaData: QTableMetaData): Set<string>
   {
      const rs = new Set<string>();
      tableMetaData?.fields?.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (!field.isEditable)
         {
            rs.add(fieldName);
         }
      });
      return (rs);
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
    *******************************************************************************/
   public static getValuesForCopy(tableMetaData: QTableMetaData, recordValues: Map<string, any>): { [fieldName: string]: any }
   {
      const rs: { [fieldName: string]: any } = {};
      tableMetaData.fields.forEach((field: QFieldMetaData, fieldName: string) =>
      {
         if (fieldName != tableMetaData.primaryKeyField && field.isEditable)
         {
            rs[fieldName] = recordValues.get(fieldName);
         }
      });
      return (rs);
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
      return ((fields ?? []).filter((field) => field.isEditable !== false && tableMetaData?.fields?.get(field.name)?.isEditable !== false));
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
      // - so "Date cannot be changed." is not found in "Create Date cannot be changed.".  of  //
      // two fields with one label, the one that is not editable gets it.                      //
      ///////////////////////////////////////////////////////////////////////////////////////////
      if (typeof error.message !== "string")
      {
         return (rs);
      }

      const fields = Array.from(tableMetaData.fields.values())
         .filter((field) => field.label)
         .sort((a, b) => (b.label.length - a.label.length) || (Number(!!a.isEditable) - Number(!!b.isEditable)));

      let message: string = error.message;
      for (let field of fields)
      {
         for (let ending of NOT_EDITABLE_MESSAGE_ENDINGS)
         {
            const fieldMessage = `${field.label} ${ending}`;
            const index = NonEditableFieldUtils.indexOfFieldMessage(message, fieldMessage);
            if (index > -1 && !rs[field.name])
            {
               rs[field.name] = fieldMessage;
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
