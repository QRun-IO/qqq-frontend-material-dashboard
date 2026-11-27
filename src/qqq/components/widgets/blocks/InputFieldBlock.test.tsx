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
import InputFieldBlock from "qqq/components/widgets/blocks/InputFieldBlock";

////////////////////////////////////////////////////////////////////////////////////////////
// the real form field needs Formik etc. - stand in for it with an input that takes the   //
// id it is given (as the real one does, passing it through to the underlying MUI input). //
////////////////////////////////////////////////////////////////////////////////////////////
jest.mock("qqq/components/forms/DynamicFormField", () =>
{
   const React = require("react");
   return {__esModule: true, default: ({id, name}: { id?: string, name: string }) => React.createElement("input", {id, name})};
});
jest.mock("qqq/components/forms/DynamicFormUtils", () => ({__esModule: true, default: {getDynamicField: () => ({})}}));
jest.mock("qqq/components/widgets/blocks/BlockElementWrapper", () =>
{
   const React = require("react");
   return {__esModule: true, default: ({children}: { children: any }) => React.createElement("div", null, children)};
});

/*******************************************************************************
 ** The label must target the id that the input actually has (not the field's
 ** name, which is no element's id) - and two blocks for the same field name
 ** must not share an id.
 *******************************************************************************/
it("points the label at the generated id of its own input", () =>
{
   (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
   const host = document.createElement("div");
   document.body.appendChild(host);
   const root = createRoot(host);

   const data: any = {blockTypeName: "INPUT_FIELD", values: {fieldMetaData: {name: "ownedMessage", label: "Owned Message", type: "STRING"}, value: ""}};
   try
   {
      act(() => root.render(<div>
         <InputFieldBlock widgetMetaData={null} data={data} />
         <InputFieldBlock widgetMetaData={null} data={data} />
      </div>));

      const labels = Array.from(host.querySelectorAll("label"));
      const inputs = Array.from(host.querySelectorAll("input"));
      expect(labels.length).toBe(2);
      expect(inputs.length).toBe(2);

      for (let i = 0; i < 2; i++)
      {
         const target = labels[i].getAttribute("for");
         expect(target).toBeTruthy();
         expect(target).not.toBe("ownedMessage");
         expect(inputs[i].id).toBe(target);
         expect(inputs[i].name).toBe("ownedMessage");
         expect(host.querySelector(`[id="${target}"]`)).toBe(inputs[i]);
      }

      expect(inputs[0].id).not.toBe(inputs[1].id);
   }
   finally
   {
      act(() => root.unmount());
      host.remove();
   }
});
