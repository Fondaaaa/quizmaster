package com.fonda.quizmaster.web.dto;

import jakarta.validation.constraints.NotBlank;

public record TeamRequest(@NotBlank String name) {}
