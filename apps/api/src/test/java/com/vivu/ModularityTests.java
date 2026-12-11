package com.vivu;

import org.junit.jupiter.api.Test;
import org.springframework.modulith.core.ApplicationModules;
import org.springframework.modulith.docs.Documenter;

/**
 * Architecture guard: fails the build if a module reaches into another module's internals or if
 * modules depend on each other in a cycle. Also generates C4/PlantUML diagrams of the modules.
 */
class ModularityTests {

    private final ApplicationModules modules = ApplicationModules.of(VivuApiApplication.class);

    @Test
    void modulesRespectTheirBoundaries() {
        modules.verify();
    }

    @Test
    void writeModuleDocumentation() {
        new Documenter(modules).writeDocumentation();
    }
}
