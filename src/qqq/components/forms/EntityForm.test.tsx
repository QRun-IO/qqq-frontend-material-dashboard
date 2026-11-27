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
import React from "react";
import {createRoot, Root} from "react-dom/client";
import {act} from "react-dom/test-utils";
import {MemoryRouter} from "react-router-dom";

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

jest.mock("qqq/components/misc/RecordSidebar", () => ({
   __esModule: true,
   default: () => <div data-testid="record-sidebar" />,
}));

jest.mock("qqq/components/widgets/misc/DynamicFormWidget", () =>
{
   const ReactMod = require("react");
   const WidgetMod = require("qqq/components/widgets/Widget").default;
   return {
      __esModule: true,
      default: ({widgetMetaData}: any) => ReactMod.createElement(
         WidgetMod,
         {widgetMetaData, widgetData: {hasPermission: true}},
         ReactMod.createElement("div", null, "Widget body")
      ),
   };
});

import EntityForm from "./EntityForm";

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
      capabilities: ["TABLE_SELECT", "TABLE_INSERT", "TABLE_UPDATE"],
      fields: {
         id: {name: "id", label: "ID", type: "INTEGER", isEditable: false},
         name: {name: "name", label: "Name", type: "STRING", isEditable: true},
         notes: {name: "notes", label: "Notes", type: "STRING", isEditable: true},
         insertNote: {name: "insertNote", label: "Insert Note", type: "STRING", isEditable: true},
         viewNote: {name: "viewNote", label: "View Note", type: "STRING", isEditable: true},
         plainField: {name: "plainField", label: "Plain Field", type: "STRING", isEditable: true},
      },
      sections: [
         {
            name: "identity",
            label: "Identity",
            tier: "T1",
            fieldNames: ["name"],
            helpContents: [
               {content: "Primary device identification fields.", roles: ["WRITE_SCREENS"]},
            ],
         },
         {
            name: "editDetails",
            label: "Edit Details",
            tier: "T2",
            fieldNames: ["notes"],
            helpContents: [
               {content: "Details shown when editing an existing device.", roles: ["EDIT_SCREEN"]},
            ],
         },
         {
            name: "insertDetails",
            label: "Insert Details",
            tier: "T2",
            fieldNames: ["insertNote"],
            helpContents: [
               {content: "Guidance for creating a new device.", roles: ["INSERT_SCREEN"]},
            ],
         },
         {
            name: "viewOnlySection",
            label: "View Only Section",
            tier: "T2",
            fieldNames: ["viewNote"],
            helpContents: [
               {content: "Only for view screen.", roles: ["VIEW_SCREEN"]},
            ],
         },
         {
            name: "plainSection",
            label: "Plain Section",
            tier: "T2",
            fieldNames: ["plainField"],
         },
         {
            name: "widgetSection",
            label: "Device Config",
            tier: "T3",
            widgetName: "deviceConfigWidget",
            helpContents: [
               {content: "Widget-backed section help content.", roles: ["ALL_SCREENS"]},
            ],
         },
      ],
   });

   const instance = new QInstance({
      tables: {device: table},
      processes: {},
      widgets: {
         deviceConfigWidget: {
            name: "deviceConfigWidget",
            label: "Device Config",
            type: "dynamicForm",
            isCard: true,
            hasPermission: true,
         },
      },
   });

   const record = new QRecord({
      recordLabel: "DEV-100",
      values: {
         id: 1,
         name: "Sensor A",
         notes: "Initial",
         insertNote: "",
         viewNote: "",
         plainField: "",
      },
   });

   return {table, instance, record};
}

function renderEntityForm(table: QTableMetaData, id: string): void
{
   act(() =>
   {
      root.render(
         <QContext.Provider value={{
            pageHeader: "",
            setPageHeader: jest.fn(),
            accentColor: "#0062FF",
            accentColorLight: "#C0D6F7",
            dotMenuOpen: false,
            keyboardHelpOpen: false,
            modalStack: [],
            recordAnalytics: jest.fn(),
            helpHelpActive: false,
         }}>
            <MaterialUIControllerProvider>
               <ThemeProvider theme={theme}>
                  <MemoryRouter initialEntries={[id ? `/app/device/${id}/edit` : "/app/device/create"]}>
                     <EntityForm table={table} id={id} />
                  </MemoryRouter>
               </ThemeProvider>
            </MaterialUIControllerProvider>
         </QContext.Provider>
      );
   });
}

describe("EntityForm section header help tooltips", () =>
{
   it("renders help icon tooltips for matching EDIT_SCREEN/WRITE_SCREENS/ALL_SCREENS sections in edit mode", async () =>
   {
      const {table, instance, record} = buildTestTableAndInstance();
      const qController = Client.getInstance();
      jest.spyOn(qController, "loadTableMetaData").mockResolvedValue(table);
      jest.spyOn(qController, "loadMetaData").mockResolvedValue(instance);
      jest.spyOn(qController, "get").mockResolvedValue(record);
      jest.spyOn(qController, "widget").mockResolvedValue({hasPermission: true});

      renderEntityForm(table, "1");
      await flushPromises();

      // T1 section with WRITE_SCREENS renders help icon
      const t1HelpIcon = host.querySelector("[data-qqq-id=\"section-help-identity\"]");
      expect(t1HelpIcon).not.toBeNull();
      hoverElement(t1HelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Primary device identification fields.");

      // Non-T1 section with EDIT_SCREEN renders help icon in edit mode
      const editHelpIcon = host.querySelector("[data-qqq-id=\"section-help-editdetails\"]");
      expect(editHelpIcon).not.toBeNull();
      hoverElement(editHelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Details shown when editing an existing device.");

      // Widget section with ALL_SCREENS renders help icon
      const widgetHelpIcon = host.querySelector("[data-qqq-id=\"section-help-widgetsection\"]");
      expect(widgetHelpIcon).not.toBeNull();
      hoverElement(widgetHelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Widget-backed section help content.");

      // Non-matching roles (INSERT_SCREEN, VIEW_SCREEN) and absent helpContents do NOT render help icons
      expect(host.querySelector("[data-qqq-id=\"section-help-insertdetails\"]")).toBeNull();
      expect(host.querySelector("[data-qqq-id=\"section-help-viewonlysection\"]")).toBeNull();
      expect(host.querySelector("[data-qqq-id=\"section-help-plainsection\"]")).toBeNull();
   });

   it("renders help icon tooltips for INSERT_SCREEN and omits EDIT_SCREEN in create mode", async () =>
   {
      const {table, instance} = buildTestTableAndInstance();
      const qController = Client.getInstance();
      jest.spyOn(qController, "loadTableMetaData").mockResolvedValue(table);
      jest.spyOn(qController, "loadMetaData").mockResolvedValue(instance);
      jest.spyOn(qController, "widget").mockResolvedValue({hasPermission: true});

      renderEntityForm(table, null);
      await flushPromises();

      const insertHelpIcon = host.querySelector("[data-qqq-id=\"section-help-insertdetails\"]");
      expect(insertHelpIcon).not.toBeNull();
      hoverElement(insertHelpIcon);
      expect(document.querySelector("[role=\"tooltip\"]")?.textContent).toContain("Guidance for creating a new device.");

      expect(host.querySelector("[data-qqq-id=\"section-help-editdetails\"]")).toBeNull();
      expect(host.querySelector("[data-qqq-id=\"section-help-viewonlysection\"]")).toBeNull();
      expect(host.querySelector("[data-qqq-id=\"section-help-plainsection\"]")).toBeNull();
   });
});
