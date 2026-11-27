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

import {expect, it, jest} from "@jest/globals";
import React from "react";
import {createRoot} from "react-dom/client";
import {act} from "react-dom/test-utils";
import WidgetErrorBoundary from "qqq/components/widgets/WidgetErrorBoundary";

/*******************************************************************************
 ** A widget that throws while rendering must show an error in its own place,
 ** without taking down the widget next to it - and must recover when reloaded.
 *******************************************************************************/
it("isolates a widget that throws while rendering, and retries when its reset key changes", () =>
{
   (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
   const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);

   const host = document.createElement("div");
   document.body.appendChild(host);
   const root = createRoot(host);

   let malformed = true;
   const bad  = () => { if (malformed) { throw new Error("html is an object"); } return (<span>recovered</span>); };
   const good = () => (<span>healthy neighbor</span>);

   const renderBoth = (resetKey: number) => act(() => root.render(
      <div>
         <WidgetErrorBoundary label="Bad" resetKey={resetKey} render={bad} />
         <WidgetErrorBoundary label="Good" resetKey={0} render={good} />
      </div>));

   try
   {
      renderBoth(0);
      expect(host.textContent).toContain("Bad: This widget's data could not be displayed.");
      expect(host.textContent).toContain("healthy neighbor");
      expect(host.querySelectorAll("[data-qqq-id=\"widget-render-error\"]").length).toBe(1);

      ///////////////////////////////////////////////////////////
      // same data - it stays failed (no render loop)          //
      ///////////////////////////////////////////////////////////
      renderBoth(0);
      expect(host.textContent).toContain("could not be displayed");

      /////////////////////////////////////////////////////////////
      // new data (e.g., reloaded, and now well-formed) - retry  //
      /////////////////////////////////////////////////////////////
      malformed = false;
      renderBoth(1);
      expect(host.textContent).toContain("recovered");
      expect(host.textContent).not.toContain("could not be displayed");
      expect(host.textContent).toContain("healthy neighbor");
   }
   finally
   {
      act(() => root.unmount());
      host.remove();
      consoleError.mockRestore();
   }
});
