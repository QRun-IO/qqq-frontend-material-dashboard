/*
 * QQQ - Low-code Application Framework for Engineers.
 * Copyright (C) 2021-2026.  Kingsrook, LLC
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

import {afterEach, beforeEach, describe, expect, it, jest} from "@jest/globals";
import {ThemeProvider} from "@mui/material/styles";
import {QHelpContent} from "@qrunio/qqq-frontend-core/lib/model/metaData/QHelpContent";
import {QWidgetMetaData} from "@qrunio/qqq-frontend-core/lib/model/metaData/QWidgetMetaData";
import QContext from "QContext";
import theme from "qqq/components/legacy/Theme";
import React from "react";
import {createRoot, Root} from "react-dom/client";
import {act} from "react-dom/test-utils";
import {MemoryRouter} from "react-router-dom";

jest.mock("react-markdown", () => ({
   __esModule: true,
   default: ({children}: {children: React.ReactNode}) => <>{children}</>,
}));

import {HelpTooltipIcon, SectionHelpContext} from "qqq/components/misc/HelpContent";
import Widget from "qqq/components/widgets/Widget";

let host: HTMLDivElement;
let root: Root;

beforeEach(() =>
{
   (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
   jest.useFakeTimers();
   host = document.createElement("div");
   document.body.appendChild(host);
   root = createRoot(host);
});

afterEach(() =>
{
   act(() => root.unmount());
   host.remove();
   jest.useRealTimers();
   delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
});

function hoverElement(element: Element): void
{
   act(() =>
   {
      element.dispatchEvent(new MouseEvent("mouseover", {bubbles: true}));
   });
   act(() =>
   {
      jest.advanceTimersByTime(500);
   });
}

describe("HelpTooltipIcon", () =>
{
   it("renders a help icon and displays tooltip content on hover when role matches", () =>
   {
      const helpContents = [new QHelpContent({content: "Health measurements from transmissions.", roles: ["ALL_SCREENS"]})];

      act(() =>
      {
         root.render(
            <ThemeProvider theme={theme}>
               <HelpTooltipIcon
                  helpContents={helpContents}
                  roles={["VIEW_SCREEN", "READ_SCREENS", "ALL_SCREENS"]}
                  heading="Device Readings"
                  helpContentKey="table:device;section:deviceReadings"
                  dataQqqId="section-help-devicereadings"
               />
            </ThemeProvider>
         );
      });

      const iconTrigger = host.querySelector("[data-qqq-id=\"section-help-devicereadings\"]");
      expect(iconTrigger).not.toBeNull();
      expect(iconTrigger.textContent).toContain("help_outline");

      hoverElement(iconTrigger);
      const tooltip = document.querySelector("[role=\"tooltip\"]");
      expect(tooltip).not.toBeNull();
      expect(tooltip.textContent).toContain("Device Readings");
      expect(tooltip.textContent).toContain("Health measurements from transmissions.");
   });

   it("does not render when helpContents is absent or roles do not match", () =>
   {
      const nonMatchingHelp = [new QHelpContent({content: "Edit only help", roles: ["EDIT_SCREEN"]})];

      act(() =>
      {
         root.render(
            <ThemeProvider theme={theme}>
               <HelpTooltipIcon
                  helpContents={null}
                  roles={["VIEW_SCREEN", "READ_SCREENS", "ALL_SCREENS"]}
                  dataQqqId="section-help-empty"
               />
               <HelpTooltipIcon
                  helpContents={nonMatchingHelp}
                  roles={["VIEW_SCREEN", "READ_SCREENS", "ALL_SCREENS"]}
                  dataQqqId="section-help-mismatch"
               />
            </ThemeProvider>
         );
      });

      expect(host.querySelector("[data-qqq-id=\"section-help-empty\"]")).toBeNull();
      expect(host.querySelector("[data-qqq-id=\"section-help-mismatch\"]")).toBeNull();
   });

   it("renders when helpHelpActive is enabled even without configured helpContents", () =>
   {
      act(() =>
      {
         root.render(
            <QContext.Provider value={{
               pageHeader: "",
               accentColor: "#0062FF",
               accentColorLight: "#C0D6F7",
               dotMenuOpen: false,
               keyboardHelpOpen: false,
               modalStack: [],
               helpHelpActive: true,
            }}>
               <ThemeProvider theme={theme}>
                  <HelpTooltipIcon
                     helpContents={null}
                     roles={["VIEW_SCREEN"]}
                     heading="Details"
                     helpContentKey="table:device;section:details"
                     dataQqqId="section-help-details"
                  />
               </ThemeProvider>
            </QContext.Provider>
         );
      });

      const iconTrigger = host.querySelector("[data-qqq-id=\"section-help-details\"]");
      expect(iconTrigger).not.toBeNull();
      hoverElement(iconTrigger);
      const tooltip = document.querySelector("[role=\"tooltip\"]");
      expect(tooltip).not.toBeNull();
      expect(tooltip.textContent).toContain("[table:device;section:details]");
   });

   it("stops click propagation so clicking the icon does not toggle a collapsible header", () =>
   {
      const parentClick = jest.fn();
      const helpContents = [new QHelpContent({content: "Collapsible section help", roles: ["ALL_SCREENS"]})];

      act(() =>
      {
         root.render(
            <ThemeProvider theme={theme}>
               <div onClick={parentClick}>
                  <HelpTooltipIcon
                     helpContents={helpContents}
                     roles={["VIEW_SCREEN", "ALL_SCREENS"]}
                     heading="Collapsible"
                     dataQqqId="section-help-collapsible"
                  />
               </div>
            </ThemeProvider>
         );
      });

      const iconTrigger = host.querySelector("[data-qqq-id=\"section-help-collapsible\"]") as HTMLElement;
      act(() =>
      {
         iconTrigger.click();
      });
      expect(parentClick).not.toHaveBeenCalled();
   });

   it("renders section header help tooltip inside Widget via SectionHelpContext for non-child widgets only", () =>
   {
      const widgetMetaData = new QWidgetMetaData({
         name: "deviceReadings",
         label: "Device Readings",
         type: "html",
         isCard: true,
         hasPermission: true,
      });
      const sectionHelp = {
         helpContents: [new QHelpContent({content: "Readings from transmissions.", roles: ["ALL_SCREENS"]})],
         roles: ["VIEW_SCREEN", "READ_SCREENS", "ALL_SCREENS"],
         heading: "Device Readings",
         helpContentKey: "table:device;section:deviceReadings",
         sectionName: "deviceReadings",
      };

      act(() =>
      {
         root.render(
            <MemoryRouter>
               <ThemeProvider theme={theme}>
                  <SectionHelpContext.Provider value={sectionHelp}>
                     <div id="top-level">
                        <Widget widgetMetaData={widgetMetaData} widgetData={{hasPermission: true}}>
                           <div>content</div>
                        </Widget>
                     </div>
                     <div id="nested-child">
                        <Widget widgetMetaData={widgetMetaData} widgetData={{hasPermission: true}} isChild={true}>
                           <div>nested</div>
                        </Widget>
                     </div>
                  </SectionHelpContext.Provider>
               </ThemeProvider>
            </MemoryRouter>
         );
      });

      const topLevelIcon = host.querySelector("#top-level [data-qqq-id=\"section-help-devicereadings\"]");
      expect(topLevelIcon).not.toBeNull();
      hoverElement(topLevelIcon);
      const tooltip = document.querySelector("[role=\"tooltip\"]");
      expect(tooltip).not.toBeNull();
      expect(tooltip.textContent).toContain("Readings from transmissions.");

      const nestedIcon = host.querySelector("#nested-child [data-qqq-id=\"section-help-devicereadings\"]");
      expect(nestedIcon).toBeNull();
   });
});
