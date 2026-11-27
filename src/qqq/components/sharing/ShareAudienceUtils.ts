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

export interface ParsedAudience
{
   audienceType: string;
   audienceId: string;
}

/***************************************************************************
 ** Parse the value of an audience picker option - of the form "type:id" - into
 ** its audience type and audience id.
 **
 ** Only the FIRST colon separates the two - an audience id may itself contain
 ** colons (e.g. "sample:bob" in "user:sample:bob"), and must be kept whole.
 **
 ** Returns null for a malformed value (no separator, or an empty type or id).
 ***************************************************************************/
export function parseAudienceOptionId(optionId: string | null | undefined): ParsedAudience | null
{
   if (typeof optionId !== "string")
   {
      return (null);
   }

   const separatorIndex = optionId.indexOf(":");
   if (separatorIndex < 1)
   {
      return (null);
   }

   const audienceType = optionId.substring(0, separatorIndex);
   const audienceId   = optionId.substring(separatorIndex + 1);
   if (audienceId.length === 0)
   {
      return (null);
   }

   return ({audienceType, audienceId});
}
