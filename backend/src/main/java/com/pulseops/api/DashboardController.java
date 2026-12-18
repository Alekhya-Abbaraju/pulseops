package com.pulseops.api;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.*;
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173","http://localhost:4173"})
public class DashboardController {
  private final DashboardService service;
  public DashboardController(DashboardService service) { this.service = service; }

  @GetMapping("/dashboard") public Map<String,Object> dashboard(
    @RequestParam(required=false) String serviceName,
    @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
    @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
    @RequestParam(required=false) String search) {
      return service.dashboard(serviceName, from, to, search);
  }
  
  @GetMapping("/services") public List<String> services() { return service.services(); }
  @GetMapping("/records") public List<UsageRecord> records(
    @RequestParam(required=false) String serviceName,
    @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate from,
    @RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE) LocalDate to,
    @RequestParam(required=false) String search) { return service.records(serviceName,from,to,search); }
  @GetMapping("/insights") public List<Map<String,Object>> insights() { return service.insights(); }
  @GetMapping("/quality") public Map<String,Object> quality() { return service.quality(); }
  @GetMapping("/health") public Map<String,String> health() { return Map.of("status","ok","app","PulseOps API"); }
}
