/*
 * QQQ - Low-code Application Framework for Engineers.
 * Copyright (C) 2021-2022.  Kingsrook, LLC
 * 651 N Broad St Ste 205 # 6917 | Middletown DE 19709 | United States
 * contact@kingsrook.com
 * https://github.com/Kingsrook/
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/////////////////////////////////////////////////////////////////////////////////////
// this file "magically" works with http-proxy-middleware.                         //
// Most API calls to the qqq backend (e.g., through QController) do NOT go through //
// the React Router.  However, exports do (presumably because they are full-       //
// page style requests, not ajax/fetches), so they need specific proxy config.     //
/////////////////////////////////////////////////////////////////////////////////////
const {createProxyMiddleware} = require("http-proxy-middleware");

module.exports = function (app)
{
   let port = 8000;
   if(process.env.REACT_APP_PROXY_LOCALHOST_PORT)
   {
      port = process.env.REACT_APP_PROXY_LOCALHOST_PORT;
   }

   ///////////////////////////////////////////////////////////////////////////////
   // Get base path from environment variable or default to common paths        //
   // Set via: REACT_APP_BASE_PATH=/admin npm start                             //
   ///////////////////////////////////////////////////////////////////////////////
   const commonBasePaths = [
      "/admin",
      "/dashboard",
      "/app",
      "" // Root path (no prefix)
   ];

   // Allow override via environment variable
   let basePaths = commonBasePaths;
   if (process.env.REACT_APP_BASE_PATH)
   {
      basePaths = [process.env.REACT_APP_BASE_PATH, ""]; // Always include root
      console.log(`Using custom base path from REACT_APP_BASE_PATH: ${process.env.REACT_APP_BASE_PATH}`);
   }

   function getRequestHandler(pathPrefix)
   {
      return createProxyMiddleware({
         target: `http://localhost:${port}`,
         changeOrigin: true,
         pathRewrite: pathPrefix ? {
            [`^${pathPrefix}`]: pathPrefix // Keep the prefix when forwarding
         } : undefined
      });
   }

   ///////////////////////////////////////////////////////////////////////////////
   // API routes that need to be proxied to the backend                         //
   ///////////////////////////////////////////////////////////////////////////////
   const apiRoutes = [
      "/data/*/export/*",
      "/download/*",
      "/metaData/*",
      "/metaData",
      "/data/*",
      "/possibleValues/*",
      "/possibleValues",
      "/widget/*",
      "/serverInfo",
      "/manageSession",
      "/processes",
      "/reports",
      "/images",
      "/api*",
      "/*api",
      "/qqq/*",
      "/dynamic-qfmd-components/*",
      "/material-dashboard-backend/*"
   ];

   ///////////////////////////////////////////////////////////////////////////////
   // Register proxy routes for each base path                                  //
   ///////////////////////////////////////////////////////////////////////////////
   console.log("Setting up API proxies to http://localhost:" + port);
   basePaths.forEach(basePath =>
   {
      apiRoutes.forEach(route =>
      {
         const fullRoute = basePath + route;
         app.use(fullRoute, getRequestHandler(basePath));
         if (basePath !== "")
         {
            console.log(`  Proxying: ${fullRoute} -> http://localhost:${port}${fullRoute}`);
         }
      });
   });
   console.log("API proxy setup complete");
};
