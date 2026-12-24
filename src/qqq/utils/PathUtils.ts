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

/*******************************************************************************
 ** Utility functions for path handling and base path detection
 *******************************************************************************/

let cachedBasePath: string | null = null;

/*******************************************************************************
 ** Detects the base path where this SPA is hosted by examining the current URL
 ** and the location of the index.html that was loaded.
 **
 ** This allows the SPA to be deployed at any path (e.g., /admin, /dashboard, /)
 ** without requiring a rebuild.
 **
 ** The detection logic:
 ** 1. First checks if PUBLIC_URL environment variable is set (for build-time override)
 ** 2. Then examines window.location.pathname to find the base path
 ** 3. Defaults to "/" if hosted at root
 **
 ** @returns The base path (e.g., "/admin", "/dashboard", or "/")
 *******************************************************************************/
export function getBasePath(): string
{
   if (cachedBasePath !== null)
   {
      return cachedBasePath;
   }

   /////////////////////////////////////////////////////////////////////
   // Check if PUBLIC_URL is set (for build-time or env-var override) //
   // Ignore "." which is used for relative paths in package.json     //
   /////////////////////////////////////////////////////////////////////
   if (process.env.PUBLIC_URL && process.env.PUBLIC_URL !== "/" && process.env.PUBLIC_URL !== ".")
   {
      cachedBasePath = process.env.PUBLIC_URL;
      return cachedBasePath;
   }

   ///////////////////////////////////////////////////////////////////////////////
   // During SSR or build, window may not exist - return default                //
   ///////////////////////////////////////////////////////////////////////////////
   if (typeof window === "undefined")
   {
      cachedBasePath = "/";
      return cachedBasePath;
   }

   ///////////////////////////////////////////////////////////////////////////////
   // Detect base path from the current URL by looking at where index.html was //
   // served from. The script tag src will be relative to the base path.       //
   ///////////////////////////////////////////////////////////////////////////////
   const pathname = window.location.pathname;

   ///////////////////////////////////////////////////////////////////////
   // If we're at root or the path looks like just a file, return "/"  //
   ///////////////////////////////////////////////////////////////////////
   if (pathname === "/" || pathname === "/index.html")
   {
      cachedBasePath = "/";
      return cachedBasePath;
   }

   /////////////////////////////////////////////////////////////////////////////
   // Look for the main React script tag to determine where we're hosted     //
   // The script src will be like "/admin/static/js/main.*.js"               //
   /////////////////////////////////////////////////////////////////////////////
   if (typeof document !== "undefined")
   {
      const scripts = document.getElementsByTagName("script");
      for (let i = 0; i < scripts.length; i++)
      {
         const src = scripts[i].src;
         if (src && src.includes("/static/js/main."))
         {
            const url = new URL(src);
            const scriptPath = url.pathname;

            ///////////////////////////////////////////////////////////////////
            // Extract base path: /admin/static/js/main.*.js -> /admin      //
            ///////////////////////////////////////////////////////////////////
            const staticIndex = scriptPath.indexOf("/static/");
            if (staticIndex > 0)
            {
               cachedBasePath = scriptPath.substring(0, staticIndex);
               return cachedBasePath;
            }
         }
      }
   }

   ///////////////////////////////////////////////////////////////////////////////
   // Fallback: If pathname has multiple segments, assume first segment is base //
   // e.g., /admin/users/123 -> /admin                                          //
   ///////////////////////////////////////////////////////////////////////////////
   const segments = pathname.split("/").filter(s => s.length > 0);
   if (segments.length > 0)
   {
      ///////////////////////////////////////////////////////////////////////////
      // Check if the first segment looks like a route within the app         //
      // (common route patterns that should NOT be considered base paths)     //
      ///////////////////////////////////////////////////////////////////////////
      const firstSegment = segments[0];
      const appRoutePatterns = ["apps", "records", "processes", "reports", "no-apps"];

      if (!appRoutePatterns.includes(firstSegment))
      {
         cachedBasePath = "/" + firstSegment;
         return cachedBasePath;
      }
   }

   ///////////////////////////
   // Default to root path  //
   ///////////////////////////
   cachedBasePath = "/";
   return cachedBasePath;
}

/*******************************************************************************
 ** Clears the cached base path (useful for testing)
 *******************************************************************************/
export function clearBasePathCache(): void
{
   cachedBasePath = null;
}

/*******************************************************************************
 ** Gets the base path for API calls. APIs are served relative to the SPA
 ** base path, so if the SPA is at /admin, APIs are at /admin/metaData, etc.
 **
 ** @returns The API base path (same as the SPA base path)
 *******************************************************************************/
export function getApiBasePath(): string
{
   ////////////////////////////////////////////////////////////////////////
   // APIs move with the SPA - if SPA is at /admin, APIs are at /admin/* //
   ////////////////////////////////////////////////////////////////////////
   return getBasePath();
}

