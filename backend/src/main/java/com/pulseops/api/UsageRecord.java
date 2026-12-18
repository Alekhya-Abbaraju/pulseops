package com.pulseops.api;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.time.LocalDate;
public record UsageRecord(LocalDate date, String service, String region, long requests, long errors,
  @JsonProperty("p95_ms") Double p95Ms, @JsonProperty("cost_usd") double costUsd) {}
