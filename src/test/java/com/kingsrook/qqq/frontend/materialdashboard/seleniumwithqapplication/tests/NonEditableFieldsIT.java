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


import java.io.Serializable;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import com.kingsrook.qqq.backend.core.actions.customizers.AbstractPreInsertCustomizer;
import com.kingsrook.qqq.backend.core.actions.customizers.TableCustomizerInterface;
import com.kingsrook.qqq.backend.core.actions.customizers.TableCustomizers;
import com.kingsrook.qqq.backend.core.actions.tables.GetAction;
import com.kingsrook.qqq.backend.core.actions.tables.InsertAction;
import com.kingsrook.qqq.backend.core.context.CapturedContext;
import com.kingsrook.qqq.backend.core.context.QContext;
import com.kingsrook.qqq.backend.core.exceptions.QException;
import com.kingsrook.qqq.backend.core.model.actions.tables.get.GetInput;
import com.kingsrook.qqq.backend.core.model.actions.tables.insert.InsertInput;
import com.kingsrook.qqq.backend.core.model.actions.tables.update.UpdateInput;
import com.kingsrook.qqq.backend.core.model.data.QRecord;
import com.kingsrook.qqq.backend.core.model.metadata.QInstance;
import com.kingsrook.qqq.backend.core.model.metadata.code.QCodeReference;
import com.kingsrook.qqq.backend.core.model.metadata.fields.QFieldMetaData;
import com.kingsrook.qqq.backend.core.model.metadata.fields.QFieldType;
import com.kingsrook.qqq.backend.core.model.metadata.layout.QIcon;
import com.kingsrook.qqq.backend.core.model.metadata.tables.QFieldSection;
import com.kingsrook.qqq.backend.core.model.metadata.tables.QTableMetaData;
import com.kingsrook.qqq.backend.core.model.metadata.tables.Tier;
import com.kingsrook.qqq.backend.core.model.session.QSystemUserSession;
import com.kingsrook.qqq.backend.core.model.statusmessages.BadInputStatusMessage;
import com.kingsrook.qqq.backend.core.utils.StringUtils;
import com.kingsrook.qqq.backend.core.utils.ValueUtils;
import com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.lib.QBaseSeleniumWithQApplicationTest;
import com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.metadata.MemoryBackendProducer;
import com.kingsrook.qqq.frontend.materialdashboard.seleniumwithqapplication.metadata.PeopleAppProducer;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebElement;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;


/*******************************************************************************
 ** A field that is not editable is one a person may not set: the record screens
 ** show it read-only (or not at all, for a new record), and send no value for
 ** it - on an edit, on a create or on a copy.  (A create that would have to be
 ** given a value for such a field is refused: see
 ** {@link NonEditableFieldsRefusedCreateIT}.)
 **
 ** The table here is written to by a backend that holds a person's save to that:
 ** a save that sets a field that is not editable is refused as a whole, with a
 ** message that names the field ("Status cannot be set.", "Status cannot be
 ** changed."), as a bad request of the legacy data routes.  The table's
 ** customizer does the refusing, so that these tests say the same thing against
 ** a backend whose own actions refuse such a save and against one whose do not.
 **
 ** What a save sends is noted in the browser, from the request itself.
 *******************************************************************************/
public class NonEditableFieldsIT extends QBaseSeleniumWithQApplicationTest
{
   private static final String TABLE_NAME = "order";
   private static final String TABLE_PATH = "/peopleApp/greetingsApp/" + TABLE_NAME;

   private static final Integer SHIPPED_ORDER_ID = 1;
   private static final Integer NEW_ORDER_ID     = 2;
   private static final Integer NEXT_ORDER_ID    = 3;

   private static final Instant DUE_DATE_OF_THE_NEW_ORDER = Instant.parse("2026-03-04T15:30:00Z");



   /***************************************************************************
    * An order: its status is the backend's to decide, as are its key and dates.
    ***************************************************************************/
   @Override
   protected void customizeQInstance(QInstance qInstance) throws QException
   {
      QTableMetaData table = new QTableMetaData()
         .withName(TABLE_NAME)
         .withLabel("Order")
         .withBackendName(MemoryBackendProducer.NAME)
         .withField(new QFieldMetaData("id", QFieldType.INTEGER).withIsEditable(false))
         .withField(new QFieldMetaData("customer", QFieldType.STRING).withIsRequired(true))
         .withField(new QFieldMetaData("notes", QFieldType.STRING))
         .withField(new QFieldMetaData("dueDate", QFieldType.DATE_TIME))
         .withField(new QFieldMetaData("status", QFieldType.STRING).withIsEditable(false).withDefaultValue("NEW"))
         .withField(new QFieldMetaData("createDate", QFieldType.DATE_TIME).withIsEditable(false))
         .withField(new QFieldMetaData("modifyDate", QFieldType.DATE_TIME).withIsEditable(false))
         .withSection(new QFieldSection("identity", new QIcon(), Tier.T1, List.of("id", "customer")))
         .withSection(new QFieldSection("data", new QIcon(), Tier.T2, List.of("notes", "dueDate", "status")))
         .withSection(new QFieldSection("dates", new QIcon(), Tier.T3, List.of("createDate", "modifyDate")))
         .withPrimaryKeyField("id")
         .withRecordLabelFormatAndFields("%s", "customer")
         .withCustomizer(TableCustomizers.PRE_INSERT_RECORD, new QCodeReference(HoldsAPersonsSaveToWhatIsEditable.class))
         .withCustomizer(TableCustomizers.PRE_UPDATE_RECORD, new QCodeReference(HoldsAPersonsSaveToWhatIsEditable.class));

      qInstance.addTable(table);
      PeopleAppProducer.addTableToGreetingsApp(qInstance, table.getName());
   }



   /***************************************************************************
    * One order that was shipped a while ago, and one that is new: its status
    * is the status's own default (stored by the system, which may set any
    * field).
    ***************************************************************************/
   @Override
   protected void setupTestData() throws QException
   {
      HoldsAPersonsSaveToWhatIsEditable.reset();
      HoldsAPersonsSaveToWhatIsEditable.isOn = false;
      new InsertAction().execute(new InsertInput(TABLE_NAME).withRecords(List.of(
         new QRecord().withValue("id", SHIPPED_ORDER_ID).withValue("customer", "Acme").withValue("notes", "Fragile").withValue("status", "SHIPPED"),
         new QRecord().withValue("id", NEW_ORDER_ID).withValue("customer", "Initech").withValue("notes", "Urgent").withValue("status", "NEW").withValue("dueDate", DUE_DATE_OF_THE_NEW_ORDER)
      )));
      HoldsAPersonsSaveToWhatIsEditable.isOn = true;
   }



   /***************************************************************************
    * What a backend that holds a person's save to a field's isEditable does,
    * for the order table.
    ***************************************************************************/
   public static class HoldsAPersonsSaveToWhatIsEditable implements TableCustomizerInterface
   {
      static volatile boolean isOn = true;

      ///////////////////////////////////////////////////////////////////////////////////
      // for the test of a refusal: say this about the status, whatever a save carried //
      ///////////////////////////////////////////////////////////////////////////////////
      static volatile String refuseEverySaveSaying = null;



      /***************************************************************************
       *
       ***************************************************************************/
      static void reset()
      {
         isOn = true;
         refuseEverySaveSaying = null;
      }



      /***************************************************************************
       * before a default value is put in a record: what is in it is what was sent.
       ***************************************************************************/
      @Override
      public AbstractPreInsertCustomizer.WhenToRun whenToRunPreInsert(InsertInput insertInput, boolean isPreview)
      {
         return (AbstractPreInsertCustomizer.WhenToRun.BEFORE_ALL_VALIDATIONS);
      }



      /***************************************************************************
       * a value for a field that is not editable is refused, unless it is blank
       * or the field's own default.  the key and the dates are the backend's.
       ***************************************************************************/
      @Override
      public List<QRecord> preInsert(InsertInput insertInput, List<QRecord> records, boolean isPreview) throws QException
      {
         if(!isOn)
         {
            return (records);
         }

         QTableMetaData table = insertInput.getTable();
         for(QRecord record : records)
         {
            for(QFieldMetaData field : table.getFields().values())
            {
               String  value        = ValueUtils.getValueAsString(record.getValue(field.getName()));
               boolean isBackendSet = Set.of(table.getPrimaryKeyField(), "createDate", "modifyDate").contains(field.getName());
               if(!field.getIsEditable() && !isBackendSet && StringUtils.hasContent(value) && !value.equals(ValueUtils.getValueAsString(field.getDefaultValue())))
               {
                  record.addError(new BadInputStatusMessage(field.getLabel() + " cannot be set."));
               }
            }
            refuseIfToldTo(record);
         }
         return (records);
      }



      /***************************************************************************
       * a value for a field that is not editable is refused if it differs from
       * the stored one.  the key says which record it is; the modify date is the
       * backend's.
       ***************************************************************************/
      @Override
      public List<QRecord> preUpdate(UpdateInput updateInput, List<QRecord> records, boolean isPreview, Optional<List<QRecord>> oldRecordList) throws QException
      {
         if(!isOn)
         {
            return (records);
         }

         QTableMetaData table = updateInput.getTable();
         for(QRecord record : records)
         {
            QRecord stored = new GetAction().executeForRecord(new GetInput(TABLE_NAME).withPrimaryKey(record.getValue(table.getPrimaryKeyField())));
            for(QFieldMetaData field : table.getFields().values())
            {
               boolean isBackendSet = Set.of(table.getPrimaryKeyField(), "modifyDate").contains(field.getName());
               if(!field.getIsEditable() && !isBackendSet && record.getValues().containsKey(field.getName()))
               {
                  String value       = Objects.requireNonNullElse(ValueUtils.getValueAsString(record.getValue(field.getName())), "");
                  String storedValue = Objects.requireNonNullElse(ValueUtils.getValueAsString(stored.getValue(field.getName())), "");
                  if(!value.equals(storedValue))
                  {
                     record.addError(new BadInputStatusMessage(field.getLabel() + " cannot be changed."));
                  }
               }
            }
            refuseIfToldTo(record);
         }
         return (records);
      }



      /***************************************************************************
       *
       ***************************************************************************/
      private static void refuseIfToldTo(QRecord record)
      {
         if(refuseEverySaveSaying != null && record.getErrors().isEmpty())
         {
            record.addError(new BadInputStatusMessage(refuseEverySaveSaying));
         }
      }
   }



   /*******************************************************************************
    ** An edit shows the status read-only, with its value, and sends only what a
    ** person may set - not the record whole: so it is stored, and the status, the
    ** key and the dates are not among what was sent (the key is in the path).  A
    ** field a person may set is sent empty when it is empty (the due date).
    *******************************************************************************/
   @Test
   void testAnEditShowsWhatIsNotEditableReadOnlyAndDoesNotSendIt() throws QException
   {
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(TABLE_PATH + "/" + SHIPPED_ORDER_ID + "/edit", "Edit Order: Acme");

      WebElement statusInput = qfmdSeleniumLib.inputTextField("status");
      assertFalse(statusInput.isEnabled(), "the status is not an input a person can type in");
      assertEquals("SHIPPED", statusInput.getAttribute("value"));
      assertFalse(qfmdSeleniumLib.inputTextField("id").isEnabled());

      startNotingWhatSavesSend();
      qfmdSeleniumLib.inputTextField("notes", ", this side up");
      qfmdSeleniumLib.clickSaveButton();
      qfmdSeleniumLib.waitForAlert("Order successfully updated");

      assertEquals(List.of("PUT /data/order/1: customer,dueDate,notes"), whatSavesSent());

      QRecord stored = getOrder(SHIPPED_ORDER_ID);
      assertEquals("Fragile, this side up", stored.getValueString("notes"));
      assertEquals("SHIPPED", stored.getValueString("status"));
   }



   /*******************************************************************************
    ** A copy of a record whose fields that are not editable hold nothing but their
    ** own defaults (the new order: its status is the default) works.  It has no
    ** input for the status, and does not send the status, the key or the dates of
    ** the record it was made from - and is not refused for the key and the dates,
    ** which a new record never has from another.  It does send what a person may
    ** set and did not touch: a date-time among it, which is stored with the copy.
    *******************************************************************************/
   @Test
   void testACopySendsOnlyWhatAPersonMaySet() throws QException
   {
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(TABLE_PATH + "/" + NEW_ORDER_ID + "/copy", "Copy Order: Initech");

      assertEquals("Initech", qfmdSeleniumLib.inputTextField("customer").getAttribute("value"));
      assertEquals("Urgent", qfmdSeleniumLib.inputTextField("notes").getAttribute("value"));
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"status\"]");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"id\"]");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"createDate\"]");
      qSeleniumLib.waitForSelectorToNotExist(".MuiAlert-root");

      startNotingWhatSavesSend();
      qfmdSeleniumLib.inputTextField("customer", " Again");
      qfmdSeleniumLib.clickSaveButton();
      qfmdSeleniumLib.waitForAlert("Order successfully created");

      assertEquals(List.of("POST /data/order: customer,dueDate,notes"), whatSavesSent());

      QRecord copy = getOrder(NEXT_ORDER_ID);
      assertEquals("Initech Again", copy.getValueString("customer"));
      assertEquals("Urgent", copy.getValueString("notes"));
      assertEquals("NEW", copy.getValueString("status"));
      assertEquals(DUE_DATE_OF_THE_NEW_ORDER, copy.getValueInstant("dueDate"));
   }



   /*******************************************************************************
    ** A copy of a record that has a value for a field that is not editable (the
    ** shipped order's status) would be saved without it: it is refused, with the
    ** reason, in place of the form.  Nothing is sent.
    *******************************************************************************/
   @Test
   void testACopyThatWouldLeaveOutAValueThatIsNotEditableIsRefused() throws QException
   {
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(TABLE_PATH + "/" + SHIPPED_ORDER_ID + "/copy", "Copy Order: Acme");
      startNotingWhatSavesSend();

      qfmdSeleniumLib.waitForAlert("Order cannot be copied: Status is not editable, and a copy would be saved without it.");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"customer\"]");
      qSeleniumLib.waitForSelectorContainingToNotExist("button", "Save");

      assertEquals(List.of(), whatSavesSent());
   }



   /*******************************************************************************
    ** A create has no input for the status and does not send it - not its default
    ** either, which the backend applies.
    *******************************************************************************/
   @Test
   void testACreateSendsOnlyWhatAPersonMaySet() throws QException
   {
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(TABLE_PATH + "/create", "Creating New Order");
      qSeleniumLib.waitForSelectorToNotExist("input[name=\"status\"]");

      startNotingWhatSavesSend();
      qfmdSeleniumLib.inputTextField("customer", "Initech");
      qfmdSeleniumLib.clickSaveButton();
      qfmdSeleniumLib.waitForAlert("Order successfully created");

      assertEquals(List.of("POST /data/order: customer,dueDate,notes"), whatSavesSent());
      assertEquals("NEW", getOrder(NEXT_ORDER_ID).getValueString("status"));
   }



   /*******************************************************************************
    ** When the backend refuses a save and names a field, its message is shown at
    ** the top of the form and by the field - a read-only one included; nothing is
    ** stored; and the message by the field is gone once a save goes through.
    *******************************************************************************/
   @Test
   void testARefusalThatNamesAFieldIsShownByTheField() throws QException
   {
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain(TABLE_PATH + "/" + SHIPPED_ORDER_ID + "/edit", "Edit Order: Acme");
      qfmdSeleniumLib.inputTextField("notes", ", this side up");

      HoldsAPersonsSaveToWhatIsEditable.refuseEverySaveSaying = "Status cannot be changed.";
      qfmdSeleniumLib.clickSaveButton();

      qfmdSeleniumLib.waitForAlert("Error updating Order: Status cannot be changed.");
      qSeleniumLib.waitForSelectorContaining("[data-refused-save-field=\"status\"]", "Status cannot be changed.");
      qSeleniumLib.waitForSelectorToNotExist("[data-refused-save-field=\"notes\"]");
      assertEquals("Fragile", getOrder(SHIPPED_ORDER_ID).getValueString("notes"));

      HoldsAPersonsSaveToWhatIsEditable.refuseEverySaveSaying = null;
      qfmdSeleniumLib.clickSaveButton();
      qfmdSeleniumLib.waitForAlert("Order successfully updated");
      assertEquals("Fragile, this side up", getOrder(SHIPPED_ORDER_ID).getValueString("notes"));
   }



   /***************************************************************************
    * from now on, note each save of an order that the page sends: its method,
    * its path, and the names of the parts of its body - i.e., of the fields
    * that it sends a value for.
    ***************************************************************************/
   private void startNotingWhatSavesSend()
   {
      ((JavascriptExecutor) driver).executeScript("""
         window.savesSent = [];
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
            const isInsert = this.savedMethod === "POST" && this.savedPath === "/data/%s";
            const isUpdate = this.savedMethod === "PUT" && this.savedPath.startsWith("/data/%s/");
            if((isInsert || isUpdate) && body instanceof FormData)
            {
               window.savesSent.push(this.savedMethod + " " + this.savedPath + ": " + Array.from(new Set(body.keys())).sort().join(","));
            }
            return send.apply(this, arguments);
         };
         """.formatted(TABLE_NAME, TABLE_NAME));
   }



   /***************************************************************************
    * the saves the page sent since startNotingWhatSavesSend, as
    * "METHOD path: fieldName,fieldName".
    ***************************************************************************/
   @SuppressWarnings("unchecked")
   private List<String> whatSavesSent()
   {
      return ((List<String>) ((JavascriptExecutor) driver).executeScript("return window.savesSent;"));
   }



   /***************************************************************************
    * an order as it is stored.
    ***************************************************************************/
   private QRecord getOrder(Serializable id) throws QException
   {
      List<QRecord> rs = new ArrayList<>();
      QContext.withTemporaryContext(new CapturedContext(testApplicationServer.getQInstance(), new QSystemUserSession()), () ->
      {
         rs.add(new GetAction().executeForRecord(new GetInput(TABLE_NAME).withPrimaryKey(id)));
      });
      assertFalse(rs.isEmpty());
      return (rs.get(0));
   }

}
