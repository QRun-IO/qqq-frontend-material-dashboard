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

import {Alert, Box} from "@mui/material";
import React, {Component, ErrorInfo, ReactNode} from "react";

/***************************************************************************
 ** Calls the supplied render function while rendering - so that if it throws
 ** (e.g., on a malformed widget payload), the error is thrown by a descendant
 ** of WidgetErrorBoundary, and so can be caught by it.
 ***************************************************************************/
function WidgetContentsRenderer({render}: { render: () => ReactNode }): JSX.Element
{
   return (<>{render()}</>);
}

interface Props
{
   /////////////////////////////////////////////////////////////////////////////////////
   // renders the widget - called inside the boundary, so errors in it are contained. //
   /////////////////////////////////////////////////////////////////////////////////////
   render: () => ReactNode;

   /////////////////////////////////////////////////////////////////////////////////
   // when this changes (e.g., a widget's data is reloaded), a failed widget will //
   // try rendering again.                                                        //
   /////////////////////////////////////////////////////////////////////////////////
   resetKey?: any;
   label?: string;
}

interface State
{
   hasError: boolean;
   resetKey: any;
}

/***************************************************************************
 ** Isolates a single widget on a dashboard/record/process screen: if the widget
 ** can't render what the backend gave it, only that widget's card shows an
 ** error - the page, and the other widgets on it, are unaffected.
 ***************************************************************************/
export default class WidgetErrorBoundary extends Component<Props, State>
{
   constructor(props: Props)
   {
      super(props);
      this.state = {hasError: false, resetKey: props.resetKey};
   }

   static getDerivedStateFromError(): Partial<State>
   {
      return ({hasError: true});
   }

   static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null
   {
      if (props.resetKey !== state.resetKey)
      {
         return ({hasError: false, resetKey: props.resetKey});
      }
      return (null);
   }

   componentDidCatch(error: Error, errorInfo: ErrorInfo)
   {
      console.error(`Error rendering widget${this.props.label ? ` [${this.props.label}]` : ""}`, error, errorInfo);
   }

   render()
   {
      if (this.state.hasError)
      {
         return (
            <Box sx={{width: "100%"}} data-qqq-id="widget-render-error">
               <Alert severity="error">
                  {this.props.label ? `${this.props.label}: ` : ""}This widget&apos;s data could not be displayed.
               </Alert>
            </Box>
         );
      }

      return (<WidgetContentsRenderer render={this.props.render} />);
   }
}
