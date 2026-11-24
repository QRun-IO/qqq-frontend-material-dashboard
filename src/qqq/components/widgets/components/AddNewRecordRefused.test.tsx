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

import {expect, it} from "@jest/globals";
import {ThemeProvider} from "@mui/material/styles";
import theme from "qqq/components/legacy/Theme";
import React from "react";
import {createRoot} from "react-dom/client";
import {act} from "react-dom/test-utils";
import AddNewRecordRefused from "./AddNewRecordRefused";

const REASON = "Order Line cannot be created from here: Order is not editable.";

/*******************************************************************************
 ** An "add" that is not offered says why to everyone: the reason is text on the
 ** page, the keyboard gets to the button, and the reason is what describes it.
 *******************************************************************************/
it("shows the reason as text beside the button, keeps the button in reach of the keyboard, and describes it by the reason", () =>
{
   (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
   const host = document.createElement("div");
   document.body.appendChild(host);
   const root = createRoot(host);
   try
   {
      act(() => root.render(<ThemeProvider theme={theme}><AddNewRecordRefused label="Add new" reason={REASON} /></ThemeProvider>));

      /////////////////////////////////////////////////////////
      // the reason is on the page, as text: no hover needed //
      /////////////////////////////////////////////////////////
      const reason = host.querySelector("[data-qqq-id=\"add-new-record-refused-reason\"]");
      expect(reason.textContent).toBe(REASON);
      expect(host.querySelector("[role=\"tooltip\"]")).toBeNull();

      ///////////////////////////////////////////////////////////////////////////////////////////
      // the button says that it is not available, and is described by the reason - but is not //
      // disabled the way that takes a button out of the tab order: the keyboard gets to it    //
      ///////////////////////////////////////////////////////////////////////////////////////////
      const button = host.querySelector("button");
      expect(button.textContent).toBe("Add new");
      expect(button.getAttribute("aria-disabled")).toBe("true");
      expect(button.getAttribute("aria-describedby")).toBe(reason.id);
      expect(reason.id).toBeTruthy();
      expect(button.disabled).toBe(false);
      expect(button.tabIndex).toBe(0);
      button.focus();
      expect(document.activeElement).toBe(button);

      /////////////////////////////////////////////
      // using it does nothing, and it stays put //
      /////////////////////////////////////////////
      act(() => button.click());
      expect(host.querySelector("button")).toBe(button);
   }
   finally
   {
      act(() => root.unmount());
      host.remove();
   }
});
