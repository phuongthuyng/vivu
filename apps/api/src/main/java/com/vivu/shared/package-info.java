/**
 * Shared kernel: cross-cutting building blocks (errors, security helpers, configuration)
 * that every module may use. Keep this module small; business logic never lives here.
 */
@ApplicationModule(type = ApplicationModule.Type.OPEN)
package com.vivu.shared;

import org.springframework.modulith.ApplicationModule;
