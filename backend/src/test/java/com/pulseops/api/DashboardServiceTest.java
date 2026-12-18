package com.pulseops.api;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class DashboardServiceTest {
  @Test void removesOnlyExactDuplicatesAndReportsQuality() {
    DashboardService service = new DashboardService(new ObjectMapper().findAndRegisterModules());
    assertEquals(240, service.records(null,null,null,null).size());
    var quality = service.quality();
    assertEquals(1L, quality.get("duplicateRowsRemoved"));
    assertEquals(2L, quality.get("missingLatencyRows"));
    assertEquals(1L, quality.get("negativeCostRows"));
    assertEquals(8, service.services().size());
    assertTrue(((java.util.List<?>)quality.get("issues")).size() >= 4);
  }
  @Test void detectsSearchRegression() {
    DashboardService service = new DashboardService(new ObjectMapper().findAndRegisterModules());
    assertEquals("search", service.insights().get(0).get("service"));
    assertTrue((Double)service.insights().get(0).get("latencyMultiplier") > 3.0);
  }
}
