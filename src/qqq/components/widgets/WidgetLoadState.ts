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

export type WidgetLoadState = "loading" | "loaded" | "error";

/***************************************************************************
 ** Widget types whose renderers show a loading skeleton whenever their data
 ** lacks the expected members.  For these, DashboardWidgets needs to tell a
 ** widget that is still loading apart from one that loaded empty, or failed.
 ***************************************************************************/
export const WIDGET_TYPES_WITH_LOAD_STATES = ["html", "composite", "multiStatistics", "stepper", "smallLineChart", "barChart"];

/***************************************************************************
 ** Determine whether a widget is still loading, has loaded (even if what it
 ** loaded is empty), or failed to load.
 **
 ** DashboardWidgets seeds each widget's data with an empty object while the
 ** request is outstanding, and then marks the data it gets back with
 ** errorLoading=false (or true, on failure).  Widgets given initial data (e.g.,
 ** inside a process) are loaded from the start.
 ***************************************************************************/
export function getWidgetLoadState(data: any, errorLoading: any, hasInitialData: boolean): WidgetLoadState
{
   if (errorLoading || data?.errorLoading === true)
   {
      return ("error");
   }

   if (data && (hasInitialData || data.errorLoading === false))
   {
      return ("loaded");
   }

   return ("loading");
}

/***************************************************************************
 ** For a loaded widget of one of the WIDGET_TYPES_WITH_LOAD_STATES, does the
 ** data lack what the renderer needs, so that there's nothing to show?
 ***************************************************************************/
export function isWidgetDataEmpty(widgetType: string, data: any): boolean
{
   switch (widgetType)
   {
      case "html":
         return (typeof data?.html !== "string" || data.html.trim() === "");
      case "composite":
         return (!Array.isArray(data?.blocks));
      case "multiStatistics":
         return (!Array.isArray(data?.statisticsGroupData));
      case "stepper":
         return (!Array.isArray(data?.steps));
      case "smallLineChart":
      case "barChart":
         return (!data?.chartData);
      default:
         return (false);
   }
}
