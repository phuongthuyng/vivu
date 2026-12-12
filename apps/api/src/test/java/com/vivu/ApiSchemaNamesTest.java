package com.vivu;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AssignableTypeFilter;

/**
 * OpenAPI schemas are named after the simple class name, so two DTO records with the same simple name in different
 * modules silently overwrite each other in the spec (and in the generated TypeScript client). This guard keeps
 * record names unique across the whole API.
 */
class ApiSchemaNamesTest {

    @Test
    void recordSimpleNamesAreUnique() {
        var scanner = new ClassPathScanningCandidateComponentProvider(false) {
            @Override
            protected boolean isCandidateComponent(org.springframework.beans.factory.annotation.AnnotatedBeanDefinition bd) {
                return true;
            }
        };
        scanner.addIncludeFilter(new AssignableTypeFilter(Record.class));
        Map<String, List<String>> byName = scanner.findCandidateComponents("com.vivu").stream()
                .map(bd -> bd.getBeanClassName())
                .filter(n -> !n.contains("Test") && !n.contains(".support."))
                .collect(Collectors.groupingBy(n -> n.substring(n.lastIndexOf('$') + 1).substring(n.substring(n.lastIndexOf('$') + 1).lastIndexOf('.') + 1)));
        assertThat(byName).as("scanner must actually find the DTO records").hasSizeGreaterThan(40);
        var duplicates = byName.entrySet().stream().filter(e -> e.getValue().size() > 1)
                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue));
        assertThat(duplicates).as("records sharing a simple name collide in the OpenAPI spec").isEmpty();
    }
}
