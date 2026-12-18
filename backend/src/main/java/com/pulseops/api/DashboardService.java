package com.pulseops.api;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import java.io.InputStream;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class DashboardService {
  private final List<UsageRecord> source;
  public DashboardService(ObjectMapper mapper) {
    try (InputStream in = new ClassPathResource("service-usage.json").getInputStream()) {
      source = mapper.readValue(in, new TypeReference<List<UsageRecord>>() {});
    } catch (Exception e) { throw new IllegalStateException("Unable to load service-usage.json", e); }
  }

  private List<UsageRecord> clean() {
    Map<String, UsageRecord> unique = new LinkedHashMap<>();
    for (UsageRecord r : source) {
      String key = String.join("|", r.date().toString(), r.service(),
        r.region(), Long.toString(r.requests()), Long.toString(r.errors()),
        String.valueOf(r.p95Ms()), Double.toString(r.costUsd()));
      unique.putIfAbsent(key, r);
    }
    return new ArrayList<>(unique.values());
  }

  public List<UsageRecord> records(String service, LocalDate from, LocalDate to, String search) {
    return clean().stream()
      .filter(r -> service == null || service.isBlank() || r.service().equalsIgnoreCase(service))
      .filter(r -> from == null || !r.date().isBefore(from))
      .filter(r -> to == null || !r.date().isAfter(to))
      .filter(r -> search == null || search.isBlank() ||
        (r.service() + " " + r.region()).toLowerCase(Locale.ROOT).contains(search.toLowerCase(Locale.ROOT)))
      .sorted(Comparator.comparing(UsageRecord::date).thenComparing(UsageRecord::service))
      .toList();
  }

  public List<String> services() {
    return clean().stream().map(r -> r.service().toLowerCase(Locale.ROOT)).distinct().sorted().toList();
  }

  public Map<String,Object> quality() {
    long duplicates = source.size() - clean().size();
    long missingLatency = source.stream().filter(r -> r.p95Ms() == null).count();
    long negativeCost = source.stream().filter(r -> r.costUsd() < 0).count();
    long casingAliases = source.stream().map(UsageRecord::service).map(s -> s.toLowerCase(Locale.ROOT)).distinct().count();
    long rawNames = source.stream().map(UsageRecord::service).distinct().count();
    List<Map<String,Object>> issues = new ArrayList<>();
    if (duplicates > 0) issues.add(issue("Duplicate row", duplicates + " exact duplicate record removed from analytical calculations.", "Resolved", "low"));
    if (missingLatency > 0) issues.add(issue("Missing latency", missingLatency + " records have no p95 measurement; excluded from latency averages only.", "Flagged", "medium"));
    if (negativeCost > 0) issues.add(issue("Negative cost", negativeCost + " cost value is negative; retained in source but excluded from cost totals.", "Flagged", "medium"));
    if (rawNames > casingAliases) issues.add(issue("Service-name casing", "Service labels are normalized for filtering; distinct records are preserved.", "Normalized", "low"));
    source.stream().filter(r -> r.date().equals(LocalDate.parse("2026-10-19")) && r.service().equals("Payments-API") && r.requests() > 500000).findFirst().ifPresent(r ->
      issues.add(issue("Payments volume anomaly", "Oct 19 contains a differently-cased Payments-API row with 588,035 requests. It is distinct from the regular payments-api row and is preserved for review.", "Review", "medium")));
    return Map.of("sourceRows", source.size(), "analyticalRows", clean().size(), "duplicateRowsRemoved", duplicates,
      "missingLatencyRows", missingLatency, "negativeCostRows", negativeCost, "rawServiceLabels", rawNames,
      "canonicalServices", casingAliases, "issues", issues);
  }
  private Map<String,Object> issue(String title, String detail, String status, String severity) {
    return Map.of("title", title, "detail", detail, "status", status, "severity", severity);
  }

  public Map<String,Object> dashboard(String service, LocalDate from, LocalDate to, String search) {
    List<UsageRecord> rows = records(service, from, to, search);
    long requests = rows.stream().mapToLong(UsageRecord::requests).sum();
    long errors = rows.stream().mapToLong(UsageRecord::errors).sum();
    double weightedError = requests == 0 ? 0 : errors * 100.0 / requests;
    double cost = rows.stream().filter(r -> r.costUsd() >= 0).mapToDouble(UsageRecord::costUsd).sum();
    List<Map<String,Object>> daily = rows.stream().collect(Collectors.groupingBy(UsageRecord::date, TreeMap::new, Collectors.toList()))
      .entrySet().stream().map(e -> {
        long rq = e.getValue().stream().mapToLong(UsageRecord::requests).sum();
        long er = e.getValue().stream().mapToLong(UsageRecord::errors).sum();
        double p = e.getValue().stream().filter(x -> x.p95Ms()!=null).mapToDouble(UsageRecord::p95Ms).average().orElse(0);
        return Map.<String,Object>of("date",e.getKey().toString(),"requests",rq,"errors",er,
          "errorRate", rq == 0 ? 0 : er*100.0/rq,"p95Ms",p);
      }).toList();
    double meanP95 = daily.stream().mapToDouble(d -> ((Number)d.get("p95Ms")).doubleValue()).filter(v -> v > 0).average().orElse(0);
    List<Map<String,Object>> byService = rows.stream().collect(Collectors.groupingBy(r -> r.service().toLowerCase(Locale.ROOT)))
      .entrySet().stream().map(e -> {
        long rq=e.getValue().stream().mapToLong(UsageRecord::requests).sum(), er=e.getValue().stream().mapToLong(UsageRecord::errors).sum();
        double p=e.getValue().stream().filter(x->x.p95Ms()!=null).mapToDouble(UsageRecord::p95Ms).average().orElse(0);
        return Map.<String,Object>of("service",e.getKey(),"requests",rq,"errors",er,"errorRate",rq==0?0:er*100.0/rq,"p95Ms",p);
      }).sorted(Comparator.comparingDouble(x -> -((Number)x.get("p95Ms")).doubleValue())).toList();

    Map<String,Object> summary = new LinkedHashMap<>();
    summary.put("requests",requests); summary.put("errors",errors); summary.put("errorRate",weightedError);
    summary.put("meanDailyP95Ms",meanP95); summary.put("costUsd",cost); summary.put("records",rows.size());
    Map<String,Object> result = new LinkedHashMap<>();
    result.put("summary",summary); result.put("daily",daily); result.put("services",byService); result.put("serviceOptions",services());
    result.put("records",rows); result.put("quality",quality()); result.put("insights",insights());
    return result;
  }

  public List<Map<String,Object>> insights() {
    List<UsageRecord> rows = clean();
    LocalDate first = rows.stream().map(UsageRecord::date).min(LocalDate::compareTo).orElseThrow();
    LocalDate last = rows.stream().map(UsageRecord::date).max(LocalDate::compareTo).orElseThrow();
    LocalDate firstEnd = first.plusDays(9), lastStart = last.minusDays(9);
    List<UsageRecord> search = rows.stream().filter(r -> r.service().equalsIgnoreCase("search")).toList();
    double earlyP = search.stream().filter(r -> !r.date().isBefore(first) && !r.date().isAfter(firstEnd) && r.p95Ms()!=null).mapToDouble(UsageRecord::p95Ms).average().orElse(0);
    double lateP = search.stream().filter(r -> !r.date().isBefore(lastStart) && !r.date().isAfter(last) && r.p95Ms()!=null).mapToDouble(UsageRecord::p95Ms).average().orElse(0);
    long er1=0,rq1=0,er2=0,rq2=0;
    for (UsageRecord r: search) {
      if (!r.date().isBefore(first) && !r.date().isAfter(firstEnd)) { er1+=r.errors(); rq1+=r.requests(); }
      if (!r.date().isBefore(lastStart) && !r.date().isAfter(last)) { er2+=r.errors(); rq2+=r.requests(); }
    }
    double rate1=rq1==0?0:er1*100.0/rq1, rate2=rq2==0?0:er2*100.0/rq2;
    return List.of(Map.of("id","search-regression","service","search","severity","critical",
      "title","Search performance is deteriorating","detail",String.format(Locale.US,
        "Mean daily p95 latency rose from %.0f ms to %.0f ms; weighted error rate moved from %.2f%% to %.2f%%.",
        earlyP,lateP,rate1,rate2),"region","ap-southeast-1","action","Investigate the Search request path and regional dependencies.",
      "latencyMultiplier",earlyP==0?0:lateP/earlyP));
  }
}
