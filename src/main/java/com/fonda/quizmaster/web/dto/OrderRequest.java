package com.fonda.quizmaster.web.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;

public record OrderRequest(@NotNull List<Long> questionIds) {}
