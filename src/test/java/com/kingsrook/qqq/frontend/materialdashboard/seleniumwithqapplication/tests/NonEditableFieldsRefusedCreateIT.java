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

package com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.tests;


import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import com.kingsrook.qqq.backend.core.actions.dashboard.widgets.ChildRecordListRenderer;
import com.kingsrook.qqq.backend.core.actions.tables.InsertAction;
import com.kingsrook.qqq.backend.core.actions.tables.QueryAction;
import com.kingsrook.qqq.backend.core.context.CapturedContext;
import com.kingsrook.qqq.backend.core.context.QContext;
import com.kingsrook.qqq.backend.core.exceptions.QException;
import com.kingsrook.qqq.backend.core.model.actions.tables.insert.InsertInput;
import com.kingsrook.qqq.backend.core.model.actions.tables.query.QueryInput;
import com.kingsrook.qqq.backend.core.model.data.QRecord;
import com.kingsrook.qqq.backend.core.model.metadata.QInstance;
import com.kingsrook.qqq.backend.core.model.metadata.fields.QFieldMetaData;
import com.kingsrook.qqq.backend.core.model.metadata.fields.QFieldType;
import com.kingsrook.qqq.backend.core.model.metadata.joins.JoinOn;
import com.kingsrook.qqq.backend.core.model.metadata.joins.JoinType;
import com.kingsrook.qqq.backend.core.model.metadata.joins.QJoinMetaData;
import com.kingsrook.qqq.backend.core.model.metadata.layout.QIcon;
import com.kingsrook.qqq.backend.core.model.metadata.tables.Association;
import com.kingsrook.qqq.backend.core.model.metadata.tables.QFieldSection;
import com.kingsrook.qqq.backend.core.model.metadata.tables.QTableMetaData;
import com.kingsrook.qqq.backend.core.model.metadata.tables.Tier;
import com.kingsrook.qqq.backend.core.model.session.QSystemUserSession;
import com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.lib.QBaseSeleniumWithQApplicationTest;
import com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.metadata.MemoryBackendProducer;
import com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.metadata.PeopleAppProducer;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chromium.ChromiumDriver;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;


/*******************************************************************************
 ** A record that would have to be given a value for a field that is not
 ** editable cannot be created by a person: a save that carries such a value is
 ** refused by a backend that holds a person's save to a field's isEditable, and
 ** a record saved without the value is not the record that was asked for (a
 ** child without its parent).
 **
 ** So such a create is refused before anything is sent, with a reason that
 ** names the field - on the form, whatever opened it; and the "add" of a child
 ** record list is not offered where the form would refuse, and says why.  A
 ** copy that cannot be saved without such a value is refused the same way.
 **
 ** A child that is added in the form of its parent, and sent with it, is not
 ** such a create for the field that joins it to its parent: the backend sets
 ** that one.  It is one for any other value it is given from its parent.
 **
 ** What the page sends is noted in the browser, from the start of each page:
 ** every save of a record of the tables here.  None is sent, and the backend
 ** (which takes whatever it is sent, as one without the rule does) has no new
 ** record.
 *******************************************************************************/
public class NonEditableFieldsRefusedCreateIT extends QBaseSeleniumWithQApplicationTest
{
   private static final String ORDER_TABLE_NAME      = "order";
   private static final String ORDER_LINE_TABLE_NAME = "orderLine";
   private static final String JOIN_NAME             = "orderJoinOrderLine";
   private static final String ASSOCIATION_NAME      = "lines";
   private static final String WIDGET_NAME           = "orderLines";

   private static final String A_LINE_IS_GIVEN_THE_CUSTOMER_OF_ITS_ORDER = "aLineIsGivenTheCustomerOfItsOrder";

   private static final String ORDER_PATH      = "/peopleApp/greetingsApp/" + ORDER_TABLE_NAME;
   private static final String ORDER_LINE_PATH = "/peopleApp/greetingsApp/" + ORDER_LINE_TABLE_NAME;

   private static final String LINE_CANNOT_BE_CREATED = "Order Line cannot be created from here: Order is not editable.";



   /***************************************************************************
    * An order, whose status is the backend's to decide; and its lines, each
    * of which belongs to its order by a field that is not editable (and that
    * a line cannot be without).  The order shows its lines, with an "add" -
    * on its own screen, and in its form, where the lines are sent with it.
    *
    * For a test with the tag: a line also has the customer of its order, in a
    * field that is not editable, which a new line is given from the order.
    ***************************************************************************/
   @Override
   protected void customizeQInstance(QInstance qInstance) throws QException
   {
      boolean aLineIsGivenTheCustomerOfItsOrder = testInfo.getTags().contains(A_LINE_IS_GIVEN_THE_CUSTOMER_OF_ITS_ORDER);

      QTableMetaData orderLine = new QTableMetaData()
         .withName(ORDER_LINE_TABLE_NAME)
         .withLabel("Order Line")
         .withBackendName(MemoryBackendProducer.NAME)
         .withField(new QFieldMetaData("id", QFieldType.INTEGER).withIsEditable(false))
         .withField(new QFieldMetaData("orderId", QFieldType.INTEGER).withLabel("Order").withIsEditable(false).withIsRequired(true))
         .withField(new QFieldMetaData("sku", QFieldType.STRING).withLabel("SKU").withIsRequired(true))
         .withSection(new QFieldSection("identity", new QIcon(), Tier.T1, List.of("id", "orderId", "sku")))
         .withPrimaryKeyField("id")
         .withRecordLabelFormatAndFields("%s", "sku");
      if(aLineIsGivenTheCustomerOfItsOrder)
      {
         orderLine.withField(new QFieldMetaData("customerOfOrder", QFieldType.STRING).withLabel("Customer Of Order").withIsEditable(false));
         orderLine.withSection(new QFieldSection("order", new QIcon(), Tier.T2, List.of("customerOfOrder")));
      }
      qInstance.addTable(orderLine);

      qInstance.addJoin(new QJoinMetaData()
         .withName(JOIN_NAME)
         .withLeftTable(ORDER_TABLE_NAME)
         .withRightTable(ORDER_LINE_TABLE_NAME)
         .withType(JoinType.ONE_TO_MANY)
         .withJoinOn(new JoinOn("id", "orderId")));

      ChildRecordListRenderer.Builder linesWidget = ChildRecordListRenderer.widgetMetaDataBuilder(qInstance.getJoin(JOIN_NAME))
         .withName(WIDGET_NAME)
         .withLabel("Lines")
         .withCanAddChildRecord(true)
         .withManageAssociationName(ASSOCIATION_NAME);
      if(aLineIsGivenTheCustomerOfItsOrder)
      {
         linesWidget.withDefaultValuesForNewChildRecordsFromParentFields(Map.of("customerOfOrder", "customer"));
      }
      linesWidget.getWidgetMetaData().addSelfToInstance(qInstance);

      QTableMetaData order = new QTableMetaData()
         .withName(ORDER_TABLE_NAME)
         .withLabel("Order")
         .withBackendName(MemoryBackendProducer.NAME)
         .withField(new QFieldMetaData("id", QFieldType.INTEGER).withIsEditable(false))
         .withField(new QFieldMetaData("customer", QFieldType.STRING).withIsRequired(true))
         .withField(new QFieldMetaData("status", QFieldType.STRING).withIsEditable(false).withDefaultValue("NEW"))
         .withSection(new QFieldSection("identity", new QIcon(), Tier.T1, List.of("id", "customer", "status")))
         .withSection(new QFieldSection("lines", new QIcon(), Tier.T2).withWidgetName(WIDGET_NAME))
         .withAssociation(new Association().withName(ASSOCIATION_NAME).withAssociatedTableName(ORDER_LINE_TABLE_NAME).withJoinName(JOIN_NAME))
         .withPrimaryKeyField("id")
         .withRecordLabelFormatAndFields("%s", "customer");
      qInstance.addTable(order);

      PeopleAppProducer.addTableToGreetingsApp(qInstance, ORDER_TABLE_NAME);
      PeopleAppProducer.addTableToGreetingsApp(qInstance, ORDER_LINE_TABLE_NAME);
   }



   /***************************************************************************
    * One order with one line (stored by the system, which may set any field).
    ***************************************************************************/
   @Override
   protected void setupTestData() throws QException
   {
      new InsertAction().execute(new InsertInput(ORDER_TABLE_NAME).withRecords(List.of(
         new QRecord().withValue("id", 1).withValue("customer", "Acme").withValue("status", "SHIPPED")
      )));
      new InsertAction().execute(new InsertInput(ORDER_LINE_TABLE_NAME).withRecords(List.of(
         new QRecord().withValue("id", 1).withValue("orderId", 1).withValue("sku", "A-1")
      )));
   }



   /*******************************************************************************
    ** A link that opens a create with a value for the status: the create is
    ** refused, with the reason, where the form's inputs would be.  There is
    ** nothing to save with, nothing is sent, and no order is stored - with the
    ** status given or without it.
    *******************************************************************************/
   @Test
   void testACreateOpenedWithAValueForAFieldThatIsNotEditableIsRefusedAndNothingIsSent() throws QException
   {
      noteWhatSavesSendFromTheStartOfEachPage();
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_PATH + "/create#/defaultValues=" + urlEncode("{\"customer\":\"Globex\",\"status\":\"SHIPPED\"}"), "Creating New Order");

      qfmdSeleniumLib.waitForAlert("Order cannot be created from here: Status is not editable.");
      qSeleniumLib.waitForSelectorToNotExist("#create-order-form");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"customer\"]");
      qSeleniumLib.waitForSelectorContainingToNotExist("button", "Save");

      assertEquals(List.of(), whatSavesSent());
      assertEquals(List.of("Acme"), valuesStored(ORDER_TABLE_NAME, "customer"));
   }



   /*******************************************************************************
    ** A link that opens a create with the status's own default, and a value for a
    ** field a person may set: nothing has to be sent for the status (the backend
    ** applies its default), so the create is not refused, and is stored.
    *******************************************************************************/
   @Test
   void testACreateOpenedWithTheDefaultOfAFieldThatIsNotEditableIsNotRefused() throws QException
   {
      noteWhatSavesSendFromTheStartOfEachPage();
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_PATH + "/create#/defaultValues=" + urlEncode("{\"customer\":\"Globex\",\"status\":\"NEW\"}"), "Creating New Order");

      assertEquals("Globex", qfmdSeleniumLib.inputTextField("customer").getAttribute("value"));
      qSeleniumLib.waitForSelectorContainingToNotExist(".MuiAlert-root", "cannot be created");

      qfmdSeleniumLib.clickSaveButton();
      qfmdSeleniumLib.waitForAlert("Order successfully created");

      assertEquals(List.of("POST /data/order: customer"), whatSavesSent());
      assertEquals(List.of("Acme", "Globex"), valuesStored(ORDER_TABLE_NAME, "customer"));
      assertEquals(List.of("SHIPPED", "NEW"), valuesStored(ORDER_TABLE_NAME, "status"));
   }



   /*******************************************************************************
    ** The lines of an order, on the order's screen: a line would have to be given
    ** its order, by a field that is not editable.  So the "add" is there but is not
    ** offered, and says why on hover; and the link that the "add" follows, which
    ** opens the form of a new line with its order, is refused by that form with
    ** the same reason.  Nothing is sent, and no line is stored - with its order or
    ** without it.
    *******************************************************************************/
   @Test
   void testTheAddOfAChildRecordListIsNotOfferedWhereTheFormWouldRefuseAndSaysWhy() throws QException
   {
      noteWhatSavesSendFromTheStartOfEachPage();
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_PATH + "/1", "Acme");
      qSeleniumLib.waitForSelectorContaining(".widget .MuiDataGrid-cell", "A-1");

      /////////////////////////////////////
      // the add: not offered, and why   //
      /////////////////////////////////////
      WebElement addButton = qSeleniumLib.waitForSelectorContaining(".widget button", "add new");
      assertFalse(addButton.isEnabled(), "a line cannot be added from here, so the add is not offered");

      WebElement whereTheReasonIs = qSeleniumLib.waitForSelector("[data-qqq-id=\"add-new-record-refused\"]");
      assertEquals(LINE_CANNOT_BE_CREATED, whereTheReasonIs.getAttribute("aria-label"));
      qSeleniumLib.moveMouseCursorToElement(whereTheReasonIs);
      qSeleniumLib.waitForSelectorContaining(".MuiTooltip-tooltip", LINE_CANNOT_BE_CREATED);

      ///////////////////////////////////////////////////////////////////////////
      // the link the add follows where it is offered: the form refuses it too //
      ///////////////////////////////////////////////////////////////////////////
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_PATH + "/1#/createChild=" + ORDER_LINE_TABLE_NAME
         + "/defaultValues=" + urlEncode("{\"orderId\":1}") + "/disabledFields=" + urlEncode("{\"orderId\":true}"), "Acme");

      qSeleniumLib.waitForSelectorContaining(".modalEditForm .MuiAlert-root", LINE_CANNOT_BE_CREATED);
      qSeleniumLib.waitForSelectorContaining(".modalEditForm button", "Close");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"sku\"]");
      qSeleniumLib.waitForSelectorContainingToNotExist(".modalEditForm button", "Save");

      assertEquals(List.of(), whatSavesSent());
      assertEquals(List.of("A-1"), valuesStored(ORDER_LINE_TABLE_NAME, "sku"));
   }



   /*******************************************************************************
    ** A copy of a line: a line cannot be saved without its order (the field is
    ** required), and a person's copy cannot carry the order (the field is not
    ** editable).  So the copy is refused, with the reason; nothing is sent, and no
    ** line is stored.
    *******************************************************************************/
   @Test
   void testACopyThatCannotBeSavedWithoutAFieldThatIsNotEditableIsRefusedAndNothingIsSent() throws QException
   {
      noteWhatSavesSendFromTheStartOfEachPage();
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_LINE_PATH + "/1/copy", "Copy Order Line: A-1");

      qfmdSeleniumLib.waitForAlert("Order Line cannot be copied: Order is not editable, and a copy cannot be saved without it.");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"sku\"]");
      qSeleniumLib.waitForSelectorContainingToNotExist("button", "Save");

      assertEquals(List.of(), whatSavesSent());
      assertEquals(List.of("A-1"), valuesStored(ORDER_LINE_TABLE_NAME, "sku"));
   }



   /*******************************************************************************
    ** The lines of an order, in the order's form: a line that is added there is
    ** sent with its order, and the backend joins it to that order - so it needs no
    ** value for the field that joins them, which may be not editable.  The "add"
    ** is offered, and the line is stored with its order.
    *******************************************************************************/
   @Test
   void testAChildAddedInTheFormOfItsParentNeedsNoValueForTheFieldThatJoinsThem() throws QException
   {
      noteWhatSavesSendFromTheStartOfEachPage();
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_PATH + "/1/edit", "Edit Order: Acme");
      qSeleniumLib.waitForSelectorContaining(".widget .MuiDataGrid-cell", "A-1");
      qSeleniumLib.waitForSelectorToNotExist("[data-qqq-id=\"add-new-record-refused\"]");

      qSeleniumLib.waitForSelectorContaining(".widget button", "add new").click();
      qSeleniumLib.waitForSelectorContaining("h5", "Creating New Order Line");
      qfmdSeleniumLib.inputTextField("sku", "B-2");
      qfmdSeleniumLib.clickOkButton();
      qSeleniumLib.waitForSelectorContaining(".widget .MuiDataGrid-cell", "B-2");

      qfmdSeleniumLib.clickSaveButton();
      qfmdSeleniumLib.waitForAlert("Order successfully updated");

      assertEquals(List.of("PUT /data/order/1: associations,customer"), whatSavesSent());
      assertEquals(List.of("A-1", "B-2"), valuesStored(ORDER_LINE_TABLE_NAME, "sku"));
      assertEquals(List.of("1", "1"), valuesStored(ORDER_LINE_TABLE_NAME, "orderId"));
   }



   /*******************************************************************************
    ** The lines of an order, in the order's form, where a new line is given the
    ** customer of its order in a field that is not editable: the line would be
    ** sent without it.  So the "add" is not offered, and says why; nothing is sent.
    *******************************************************************************/
   @Test
   @Tag(A_LINE_IS_GIVEN_THE_CUSTOMER_OF_ITS_ORDER)
   void testTheAddOfAChildInTheFormOfItsParentIsNotOfferedWhereItIsGivenAValueItCannotCarry() throws QException
   {
      noteWhatSavesSendFromTheStartOfEachPage();
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(ORDER_PATH + "/1/edit", "Edit Order: Acme");
      qSeleniumLib.waitForSelectorContaining(".widget .MuiDataGrid-cell", "A-1");

      WebElement whereTheReasonIs = qSeleniumLib.waitForSelector("[data-qqq-id=\"add-new-record-refused\"]");
      assertEquals("Order Line cannot be created from here: Customer Of Order is not editable.", whereTheReasonIs.getAttribute("aria-label"));
      assertFalse(qSeleniumLib.waitForSelectorContaining(".widget button", "add new").isEnabled(), "a line cannot be added from here, so the add is not offered");

      assertEquals(List.of(), whatSavesSent());
      assertEquals(List.of("A-1"), valuesStored(ORDER_LINE_TABLE_NAME, "sku"));
   }



   /***************************************************************************
    * from the start of every page this browser loads from now on, note each
    * save of an order or of a line that the page sends: its method, its path,
    * and the names of the parts of its body - i.e., of the fields that it
    * sends a value for.  (kept for the browser's session, so that it is not
    * lost if a page is loaded again.)
    ***************************************************************************/
   private void noteWhatSavesSendFromTheStartOfEachPage()
   {
      ((ChromiumDriver) driver).executeCdpCommand("Page.addScriptToEvaluateOnNewDocument", Map.of("source", """
         (function()
         {
            const open = XMLHttpRequest.prototype.open;
            const send = XMLHttpRequest.prototype.send;
            XMLHttpRequest.prototype.open = function(method, url)
            {
               this.savedMethod = String(method).toUpperCase();
               this.savedPath = String(url).replace(/^https?:\\/\\/[^\\/]+/, "").split("?")[0];
               return open.apply(this, arguments);
            };
            XMLHttpRequest.prototype.send = function(body)
            {
               const isInsert = this.savedMethod === "POST" && /^\\/data\\/(%s|%s)$/.test(this.savedPath);
               const isUpdateOrDelete = ["PUT", "PATCH", "DELETE"].indexOf(this.savedMethod) > -1 && /^\\/data\\/(%s|%s)\\//.test(this.savedPath);
               if(isInsert || isUpdateOrDelete)
               {
                  const names = body instanceof FormData ? Array.from(new Set(body.keys())).sort().join(",") : "";
                  const savesSent = JSON.parse(window.sessionStorage.getItem("savesSent") || "[]");
                  savesSent.push(this.savedMethod + " " + this.savedPath + ": " + names);
                  window.sessionStorage.setItem("savesSent", JSON.stringify(savesSent));
               }
               return send.apply(this, arguments);
            };
         })();
         """.formatted(ORDER_TABLE_NAME, ORDER_LINE_TABLE_NAME, ORDER_TABLE_NAME, ORDER_LINE_TABLE_NAME)));
   }



   /***************************************************************************
    * the saves the pages sent since noteWhatSavesSendFromTheStartOfEachPage,
    * as "METHOD path: fieldName,fieldName".
    ***************************************************************************/
   @SuppressWarnings("unchecked")
   private List<String> whatSavesSent()
   {
      return ((List<String>) ((JavascriptExecutor) driver).executeScript("return JSON.parse(window.sessionStorage.getItem(\"savesSent\") || \"[]\");"));
   }



   /***************************************************************************
    * the values of one field of the records of a table, as they are stored,
    * in the order of their keys.
    ***************************************************************************/
   private List<String> valuesStored(String tableName, String fieldName) throws QException
   {
      List<String> rs = new ArrayList<>();
      QContext.withTemporaryContext(new CapturedContext(testApplicationServer.getQInstance(), new QSystemUserSession()), () ->
      {
         new QueryAction().execute(new QueryInput(tableName)).getRecords().stream()
            .sorted((a, b) -> a.getValueInteger("id").compareTo(b.getValueInteger("id")))
            .forEach(record -> rs.add(record.getValueString(fieldName)));
      });
      return (rs);
   }



   /***************************************************************************
    *
    ***************************************************************************/
   private static String urlEncode(String s)
   {
      return (URLEncoder.encode(s, StandardCharsets.UTF_8).replace("+", "%20"));
   }

}
