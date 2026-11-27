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

/***************************************************************************
 ** Interpret a parent widget's saved selected-tab value (as read from local
 ** storage) as the index of a tab that currently exists.
 **
 ** Returns null if there is no saved value, or it isn't a whole number within
 ** the range of the tabs that are now available (e.g., if tabs were removed).
 ***************************************************************************/
export function parseStoredTabIndex(storedValue: string | null | undefined, tabCount: number | null | undefined): number | null
{
   if (storedValue === null || storedValue === undefined || storedValue.trim() === "" || !tabCount || tabCount < 1)
   {
      return (null);
   }

   const index = Number(storedValue);
   if (!Number.isInteger(index) || index < 0 || index >= tabCount)
   {
      return (null);
   }

   return (index);
}
