/*
 * QQQ - Low-code Application Framework for Engineers.
 * Copyright (C) 2021-2024.  Kingsrook, LLC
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

package com.kingsrook.qqq.frontend.materialdashboard.selenium.tests;


import java.nio.charset.StandardCharsets;
import com.kingsrook.qqq.backend.core.logging.QLogger;
import com.kingsrook.qqq.frontend.materialdashboard.selenium.lib.QBaseSeleniumTest;
import com.kingsrook.qqq.frontend.materialdashboard.selenium.lib.javalin.CapturedContext;
import com.kingsrook.qqq.frontend.materialdashboard.selenium.lib.javalin.QSeleniumJavalin;
import org.apache.commons.io.IOUtils;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.jupiter.api.Test;
import static org.assertj.core.api.Assertions.assertThat;


/*******************************************************************************
 ** Test for the scripts table
 *******************************************************************************/
public class BulkEditIT extends QBaseSeleniumTest
{
   private static final QLogger LOG = QLogger.getLogger(BulkEditIT.class);



   /*******************************************************************************
    **
    *******************************************************************************/
   @Override
   protected void addJavalinRoutes(QSeleniumJavalin qSeleniumJavalin)
   {
      addCommonRoutesForThisTest(qSeleniumJavalin);
      qSeleniumJavalin
         .withRouteToFile("/metaData/process/person.bulkEdit", "metaData/process/person.bulkEdit.json")
         .withRouteToFile("/processes/person.bulkEdit/init", "/processes/person.bulkEdit/init.json")
         .withRouteToFile("/processes/person.bulkEdit/74a03a7d-2f53-4784-9911-3a21f7646c43/step/edit", "/processes/person.bulkEdit/step/edit.json")
         .withRouteToFile("/processes/person.bulkEdit/74a03a7d-2f53-4784-9911-3a21f7646c43/step/review", "/processes/person.bulkEdit/step/review.json")
      ;
   }



   /*******************************************************************************
    **
    *******************************************************************************/
   private void addCommonRoutesForThisTest(QSeleniumJavalin qSeleniumJavalin)
   {
      super.addJavalinRoutes(qSeleniumJavalin);
      qSeleniumJavalin.withRouteToFile("/data/person/count", "data/person/count.json");
      qSeleniumJavalin.withRouteToFile("/data/person/query", "data/person/index.json");
      qSeleniumJavalin.withRouteToFile("/data/person/variants", "data/person/variants.json");
      qSeleniumJavalin.withRouteToFile("/qqq/v1/table/person/count", "qqq/v1/table/person/count.json");
      qSeleniumJavalin.withRouteToFile("/qqq/v1/table/person/query", "qqq/v1/table/person/index.json");
      qSeleniumJavalin.withRouteToString("/processes/person.bulkEdit/74a03a7d-2f53-4784-9911-3a21f7646c43/records", "[]");
   }



   /*******************************************************************************
    **
    *******************************************************************************/
   @Test
   // @RepeatedTest(100)
   void test()
   {
      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain("/peopleApp/greetingsApp/person", "Person");
      qSeleniumLib.waitForSelectorContaining("button", "selection").click();
      qSeleniumLib.waitForSelectorContaining("li", "This page").click();
      qSeleniumLib.waitForSelectorContaining("div", "records on this page are selected");

      tryWait(1000);

      qSeleniumLib.waitForSelectorContaining("button", "action").click();
      qSeleniumLib.waitForSelectorContaining("li", "bulk edit").click();

      tryWait(2000);

      /////////////////
      // edit screen //
      /////////////////
      // Wait for the bulk edit form to be fully loaded
      qSeleniumLib.waitForSelectorContaining("div", "Flip the switches next to the fields");
      qSeleniumLib.waitForSelector("#bulkEditSwitch-firstName").click();
      qSeleniumLib.waitForSelector("input[name=firstName]").click();
      qSeleniumLib.waitForSelector("input[name=firstName]").sendKeys("John");
      qSeleniumLib.waitForSelectorContaining("button", "next").click();

      ///////////////////////
      // validation screen //
      ///////////////////////
      qSeleniumLib.waitForSelectorContaining("span", "How would you like to proceed").click();
      qSeleniumLib.waitForSelectorContaining("button", "next").click();

      //////////////////////////////////////////////////////////////
      // need to change the result of the 'review' step this time //
      //////////////////////////////////////////////////////////////
      qSeleniumLib.waitForSelectorContaining("div", "Person Bulk Edit: Review").click();
      qSeleniumJavalin.clearRoutes();
      qSeleniumJavalin.stop();
      addCommonRoutesForThisTest(qSeleniumJavalin);
      qSeleniumJavalin.withRouteToFile("/processes/person.bulkEdit/74a03a7d-2f53-4784-9911-3a21f7646c43/step/review", "/processes/person.bulkEdit/step/review-result.json");
      qSeleniumJavalin.restart();
      qSeleniumLib.waitForSelectorContaining("button", "submit").click();

      ///////////////////
      // result screen //
      ///////////////////
      qSeleniumLib.waitForSelectorContaining("div", "Person Bulk Edit: Result").click();
      qSeleniumLib.waitForSelectorContaining("button", "close").click();

      // qSeleniumLib.waitForever();
   }



   /*******************************************************************************
    ** A bulk edit does not offer a field that is not editable: neither one that the
    ** backend lists for the edit screen as not editable (the email, here), nor one
    ** that it lists while the table says that it is not editable (the create date).
    ** Such a field gets no switch and no input, and only the fields that were
    ** switched on are named as the ones to change.
    *******************************************************************************/
   @Test
   void testAFieldThatIsNotEditableIsNotOffered() throws Exception
   {
      ///////////////////////////////////////////////////////////////////////////////////
      // serve the process with those two fields on its edit screen, not the fixture's //
      ///////////////////////////////////////////////////////////////////////////////////
      qSeleniumJavalin.stop();
      qSeleniumJavalin.clearRoutes();
      addCommonRoutesForThisTest(qSeleniumJavalin);
      qSeleniumJavalin
         .withRouteToString("/metaData/process/person.bulkEdit", processMetaDataListingFieldsThatAreNotEditable())
         .withRouteToFile("/processes/person.bulkEdit/init", "/processes/person.bulkEdit/init.json")
         .withRouteToFile("/processes/person.bulkEdit/74a03a7d-2f53-4784-9911-3a21f7646c43/step/edit", "/processes/person.bulkEdit/step/edit.json");
      qSeleniumJavalin.start();

      qSeleniumLib.gotoAndWaitForBreadcrumbHeaderToContain("/peopleApp/greetingsApp/person", "Person");
      qSeleniumLib.waitForSelectorContaining("button", "selection").click();
      qSeleniumLib.waitForSelectorContaining("li", "This page").click();
      qSeleniumLib.waitForSelectorContaining("div", "records on this page are selected");

      tryWait(1000);

      qSeleniumLib.waitForSelectorContaining("button", "action").click();
      qSeleniumLib.waitForSelectorContaining("li", "bulk edit").click();

      tryWait(2000);

      qSeleniumLib.waitForSelectorContaining("div", "Flip the switches next to the fields");
      qSeleniumLib.waitForSelector("#bulkEditSwitch-firstName");
      qSeleniumLib.waitForSelector("#bulkEditSwitch-birthDate");
      qSeleniumLib.waitForSelectorToNotExist("#bulkEditSwitch-email");
      qSeleniumLib.waitForSelectorToNotExist("input[name=email]");
      qSeleniumLib.waitForSelectorToNotExist("#bulkEditSwitch-createDate");
      qSeleniumLib.waitForSelectorToNotExist("input[name=createDate]");

      qSeleniumJavalin.beginCapture();
      qSeleniumLib.waitForSelector("#bulkEditSwitch-firstName").click();
      qSeleniumLib.waitForSelector("input[name=firstName]").click();
      qSeleniumLib.waitForSelector("input[name=firstName]").sendKeys("John");
      qSeleniumLib.waitForSelectorContaining("button", "next").click();

      CapturedContext editStep = qSeleniumJavalin.waitForCapturedPath("/processes/person.bulkEdit/74a03a7d-2f53-4784-9911-3a21f7646c43/step/edit");
      qSeleniumJavalin.endCapture();
      assertThat(editStep.getBody()).containsPattern("name=\"bulkEditEnabledFields\"\\s+firstName\\s+--");
      assertThat(editStep.getBody()).doesNotContain("name=\"email\"").doesNotContain("name=\"createDate\"");
   }



   /***************************************************************************
    * the fixture's bulk edit process - but with its email listed as not
    * editable, and with the person table's create date (which the table says
    * is not editable) listed as if it were.
    ***************************************************************************/
   private String processMetaDataListingFieldsThatAreNotEditable() throws Exception
   {
      JSONObject processMetaData = new JSONObject(IOUtils.toString(getClass().getResourceAsStream("/fixtures/metaData/process/person.bulkEdit.json"), StandardCharsets.UTF_8));
      JSONArray  steps           = processMetaData.getJSONObject("process").getJSONArray("frontendSteps");
      for(int i = 0; i < steps.length(); i++)
      {
         JSONObject step = steps.getJSONObject(i);
         if("edit".equals(step.getString("name")))
         {
            JSONArray formFields = step.getJSONArray("formFields");
            for(int j = 0; j < formFields.length(); j++)
            {
               JSONObject field = formFields.getJSONObject(j);
               if("email".equals(field.getString("name")))
               {
                  field.put("isEditable", false);
               }
            }

            formFields.put(new JSONObject()
               .put("name", "createDate")
               .put("label", "Create Date")
               .put("backendName", "create_date")
               .put("type", "DATE_TIME")
               .put("isRequired", false)
               .put("isEditable", true));
         }
      }
      return (processMetaData.toString());
   }



   /***************************************************************************
    *
    ***************************************************************************/
   private void tryWait(int millis)
   {
      LOG.debug("Trying a wait...");
      qSeleniumLib.waitForMillis(millis);
      LOG.debug("Proceeding post-wait...");
   }

}
