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

import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import React, {useId} from "react";

interface Props
{
   label: string;
   reason: string;
}

/*******************************************************************************
 ** An "add" that is not offered, and why - e.g., the "Add new" of a child
 ** record list whose records cannot be added from where the list is shown.
 **
 ** The reason is text on the page, beside the button - not something that only
 ** a mouse brings up.  The button stays where the keyboard goes (it is marked
 ** as not available, rather than taken out of the tab order as a disabled
 ** button is), and the reason is its description: a screen reader that arrives
 ** at it says that it is not available, and why.  Using it does nothing.
 *******************************************************************************/
export default function AddNewRecordRefused({label, reason}: Props): JSX.Element
{
   const reasonId = useId();

   return (
      <Typography variant="body2" p={2} pr={0} display="inline" position="relative" top="-0.5rem" data-qqq-id="add-new-record-refused">
         <Typography component="span" variant="caption" id={reasonId} mr={1} sx={{color: "text.secondary"}} data-qqq-id="add-new-record-refused-reason">
            {reason}
         </Typography>
         <Button
            sx={{mt: 0.75, opacity: 0.5, cursor: "not-allowed"}}
            aria-disabled="true"
            aria-describedby={reasonId}
            disableRipple
            onClick={(event) => event.preventDefault()}
         >
            {label}
         </Button>
      </Typography>
   );
}
