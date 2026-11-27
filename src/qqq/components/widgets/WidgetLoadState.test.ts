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

import {getWidgetLoadState, isWidgetDataEmpty} from "qqq/components/widgets/WidgetLoadState";

describe("getWidgetLoadState", () =>
{
   it("is loading while only the empty placeholder object is present", () =>
   {
      expect(getWidgetLoadState({}, null, false)).toBe("loading");
      expect(getWidgetLoadState(undefined, null, false)).toBe("loading");
      expect(getWidgetLoadState(null, undefined, false)).toBe("loading");
   });

   it("is loaded - even when the response was empty - once the response has been marked", () =>
   {
      expect(getWidgetLoadState({errorLoading: false}, null, false)).toBe("loaded");
      expect(getWidgetLoadState({errorLoading: false, html: ""}, null, false)).toBe("loaded");
   });

   it("is error if loading failed", () =>
   {
      expect(getWidgetLoadState({errorLoading: true}, null, false)).toBe("error");
      expect(getWidgetLoadState({}, new Error("nope"), false)).toBe("error");
      expect(getWidgetLoadState({errorLoading: false}, new Error("nope"), false)).toBe("error");
   });

   it("is loaded from the start when initial data was supplied", () =>
   {
      expect(getWidgetLoadState({html: "x"}, null, true)).toBe("loaded");
      expect(getWidgetLoadState(undefined, null, true)).toBe("loading");
   });
});

describe("isWidgetDataEmpty", () =>
{
   it("detects empty html", () =>
   {
      expect(isWidgetDataEmpty("html", {})).toBe(true);
      expect(isWidgetDataEmpty("html", {html: ""})).toBe(true);
      expect(isWidgetDataEmpty("html", {html: "  "})).toBe(true);
      expect(isWidgetDataEmpty("html", {html: {oops: true}})).toBe(true);
      expect(isWidgetDataEmpty("html", {html: "<b>hi</b>"})).toBe(false);
   });

   it("detects empty composite, multi-statistics, stepper and chart data", () =>
   {
      expect(isWidgetDataEmpty("composite", {})).toBe(true);
      expect(isWidgetDataEmpty("composite", {blocks: []})).toBe(false);
      expect(isWidgetDataEmpty("multiStatistics", {})).toBe(true);
      expect(isWidgetDataEmpty("multiStatistics", {statisticsGroupData: []})).toBe(false);
      expect(isWidgetDataEmpty("stepper", {})).toBe(true);
      expect(isWidgetDataEmpty("stepper", {steps: [{label: "a"}]})).toBe(false);
      expect(isWidgetDataEmpty("smallLineChart", {})).toBe(true);
      expect(isWidgetDataEmpty("barChart", {chartData: {labels: [], datasets: []}})).toBe(false);
   });

   it("treats other widget types as never empty", () =>
   {
      expect(isWidgetDataEmpty("table", {})).toBe(false);
   });
});
