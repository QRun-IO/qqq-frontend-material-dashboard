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
import {QInstance} from "@qrunio/qqq-frontend-core/lib/model/metaData/QInstance";
import {QTableMetaData} from "@qrunio/qqq-frontend-core/lib/model/metaData/QTableMetaData";
import {QRecord} from "@qrunio/qqq-frontend-core/lib/model/QRecord";
import QContext from "QContext";
import theme from "qqq/components/legacy/Theme";
import {MaterialUIControllerProvider} from "qqq/context";
import Client from "qqq/utils/qqq/Client";
import React, {useState} from "react";
import {createRoot, Root} from "react-dom/client";
import {act} from "react-dom/test-utils";
import {MemoryRouter, Route, Routes} from "react-router-dom";

// DashboardWidgets pulls in widgets whose dependencies ship ES modules (react-jvectormap, react-dnd), which Jest does not
// transform. A stand-in renders each widget with the real Widget, so the section help still flows from its caller to Widget.
jest.mock("qqq/components/widgets/DashboardWidgets", () =>
{
   const ReactMod = require("react");
   const WidgetMod = require("qqq/components/widgets/Widget").default;
   return {
      __esModule: true,
      default: ({widgetMetaDataList}: any) => ReactMod.createElement(
         ReactMod.Fragment,
         null,
         widgetMetaDataList.map((widgetMetaData: any) => ReactMod.createElement(
            WidgetMod,
            {key: widgetMetaData.name, widgetMetaData, widgetData: {hasPermission: true}},
            ReactMod.createElement("div", null, "Widget body")
         ))
      ),
   };
});

// react-dnd also ships ES modules; the row builder that uses it is not under test here
jest.mock("react-dnd", () => ({
   __esModule: true,
   DndProvider: ({children}: {children: unknown}) => children,
   useDrag: (): unknown[] => [{isDragging: false}, (): void => undefined, (): void => undefined],
   useDrop: (): unknown[] => [{isOver: false}, (): void => undefined],
   useDragLayer: () => ({isDragging: false}),
}));

jest.mock("react-dnd-html5-backend", () => ({
   __esModule: true,
   HTML5Backend: {},
   getEmptyImage: () => ({}),
}));

jest.mock("react-markdown", () => ({
   __esModule: true,
   default: ({children}: {children: React.ReactNode}) => <>{children}</>,
}));

jest.mock("qqq/layouts/BaseLayout", () => ({
   __esModule: true,
   default: ({children}: {children: React.ReactNode}) => <div data-testid="base-layout">{children}</div>,
}));

jest.mock("qqq/components/misc/RecordSidebar", () => ({
   __esModule: true,
   default: () => <div data-testid="record-sidebar" />,
}));

import RecordView from "./RecordView";

let host: HTMLDivElement;
let root: Root;

beforeEach(() =>
{
   (globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
   jest.useFakeTimers();
   lastHovered = null;
   host = document.createElement("div");
   document.body.appendChild(host);
   root = createRoot(host);
   localStorage.clear();
});

afterEach(() =>
{
   act(() => root.unmount());
   host.remove();
   jest.restoreAllMocks();
   jest.useRealTimers();
   delete (globalThis as any).IS_REACT_ACT_ENVIRONMENT;
});

async function flushPromises(): Promise<void>
{
   for (let i = 0; i < 6; i++)
   {
      await act(async () =>
      {
         await Promise.resolve();
      });
   }
}

let lastHovered: Element | null = null;

/** Hovers an element after moving off the last one, so only the newly hovered element's tooltip is open. */
function hoverElement(element: Element): void
{
   if (lastHovered)
   {
      const previous = lastHovered;
      act(() =>
      {
         previous.dispatchEvent(new MouseEvent("mouseout", {bubbles: true}));
      });
      act(() =>
      {
         jest.advanceTimersByTime(1000);
      });
   }
   lastHovered = element;
   act(() =>
   {
      element.dispatchEvent(new MouseEvent("mouseover", {bubbles: true}));
   });
   act(() =>
   {
      jest.advanceTimersByTime(500);
   });
}

function buildTestTableAndInstance(): {table: QTableMetaData; instance: QInstance; record: QRecord}
{
   const table = new QTableMetaData({
      name: "device",
      label: "Device",
      primaryKeyField: "id",
      iconName: "devices",
      readPermission: true,
      editPermission: true,
      insertPermission: true,
      deletePermission: false,
      capabilities: ["TABLE_SELECT", "TABLE_UPDATE"],
      fields: {
         id: {name: "id", label: "ID", type: "INTEGER"},
         iccid: {name: "iccid", label: "ICCID", type: "STRING"},
         notes: {name: "notes", label: "Notes", type: "STRING"},
         serialNumber: {name: "serialNumber", label: "Serial Number", type: "STRING"},
         firmwareVersion: {name: "firmwareVersion", label: "Firmware Version", type: "STRING"},
      },
      sections: [
         {
            name: "identity",
            label: "Identity",
            tier: "T1",
            fieldNames: ["id", "iccid"],
            helpContents: [
               {content: "Core identifying attributes for this device.", roles: ["VIEW_SCREEN"]},
            ],
         },
         {
            name: "diagnostics",
            label: "Diagnostics",
            tier: "T2",
            fieldNames: ["notes"],
            collapsible: {isCollapsible: true, initiallyOpen: true},
            helpContents: [
               {content: "Diagnostic details collected from the field.", roles: ["ALL_SCREENS"]},
            ],
         },
         {
            name: "editOnlySection",
            label: "Edit Only Section",
            tier: "T2",
            fieldNames: ["serialNumber"],
            helpContents: [
               {content: "Only relevant when editing.", roles: ["EDIT_SCREEN"]},
            ],
         },
         {
            name: "plainSection",
            label: "Plain Section",
            tier: "T2",
            fieldNames: ["firmwareVersion"],
         },
         {
            name: "deviceReadings",
            label: "Device Readings",
            tier: "T3",
            widgetName: "deviceReadingsWidget",
            helpContents: [
               {content: "Health measurements extracted from this device's transmissions.", roles: ["ALL_SCREENS"]},
            ],
         },
      ],
   });

   const instance = new QInstance({
      tables: {device: table},
      processes: {},
      widgets: {
         deviceReadingsWidget: {
            name: "deviceReadingsWidget",
            label: "Device Readings",
            type: "html",
            isCard: true,
            hasPermission: true,
         },
      },
   });

   const record = new QRecord({
      recordLabel: "DEV-100",
      values: {
         id: 1,
         iccid: "89012345",
         notes: "Healthy",
         serialNumber: "SN-42",
         firmwareVersion: "1.2.3",
      },
   });

   return {table, instance, record};
}

function RecordViewHarness({table, record}: {table: QTableMetaData; record: QRecord}): JSX.Element
{
   const [tableMetaData, setTableMetaData] = useState<QTableMetaData>(null);
   const [tableProcesses, setTableProcesses] = useState<any[]>([]);

   return (
      <QContext.Provider value={{
         pageHeader: "",
         setPageHeader: jest.fn(),
         setPageHeaderRightContent: jest.fn(),
         accentColor: "#0062FF",
         accentColorLight: "#C0D6F7",
         dotMenuOpen: false,
         keyboardHelpOpen: false,
         modalStack: [],
         tableMetaData,
         setTableMetaData,
         tableProcesses,
         setTableProcesses,
         recordAnalytics: jest.fn(),
         helpHelpActive: false,
      }}>
         <MaterialUIControllerProvider>
            <ThemeProvider theme={theme}>
               <MemoryRouter initialEntries={["/app/device/1"]}>
                  <Routes>
                     <Route path="/app/device/:id" element={<RecordView table={table} record={record} />} />
                  </Routes>
               </MemoryRouter>
            </ThemeProvider>
         </MaterialUIControllerProvider>
      </QContext.Provider>
   );
}

describe("RecordView section header help tooltips", () =>
{
   it("renders help icon tooltips on matching T1, field, and widget section headers and omits them when absent or role-mismatched", async () =>
   {
      const {table, instance, record} = buildTestTableAndInstance();
      const qController = Client.getInstance();
      jest.spyOn(qController, "loadTableMetaData").mockResolvedValue(table);
      jest.spyOn(qController, "loadMetaData").mockResolvedValue(instance);
      jest.spyOn(qController, "get").mockResolvedValue(record);
      jest.spyOn(qController, "widget").mockResolvedValue({html: "<p>OK</p>", hasPermission: true});

      act(() =>
      {
         root.render(<RecordViewHarness table={table} record={record} />);
      });
      await flushPromises();

      // T1 section with VIEW_SCREEN help renders help icon
      const t1HelpIcon = host.querySelector("[data-qqq-id=\"section-help-identity\"]");
      expect(t1HelpIcon).not.toBeNull();
      hoverElement(t1HelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Core identifying attributes for this device.");

      // Non-T1 collapsible field section with ALL_SCREENS help renders help icon and clicking it does not collapse the section
      const diagnosticsHelpIcon = host.querySelector("[data-qqq-id=\"section-help-diagnostics\"]") as HTMLElement;
      expect(diagnosticsHelpIcon).not.toBeNull();
      hoverElement(diagnosticsHelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Diagnostic details collected from the field.");
      act(() =>
      {
         diagnosticsHelpIcon.click();
      });
      expect(localStorage.getItem("qqq.recordView.collapsibleSectionOpenStates.device.diagnostics")).toBeNull();

      // Widget section with ALL_SCREENS help renders help icon on the widget header
      const widgetHelpIcon = host.querySelector("[data-qqq-id=\"section-help-devicereadings\"]");
      expect(widgetHelpIcon).not.toBeNull();
      hoverElement(widgetHelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Health measurements extracted from this device's transmissions.");

      // Non-matching role (EDIT_SCREEN) and absent helpContents do NOT render help icons
      expect(host.querySelector("[data-qqq-id=\"section-help-editonlysection\"]")).toBeNull();
      expect(host.querySelector("[data-qqq-id=\"section-help-plainsection\"]")).toBeNull();
   });
});
