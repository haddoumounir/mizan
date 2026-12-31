import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from "@nestjs/common";
import { MemberHasPermission, Session } from "@thallesp/nestjs-better-auth";
import { ImportRows, NewImport, OverviewQuery, ProfitChangeQuery } from "@workspace/contracts";
import { check } from "./check.js";
import { Overviews } from "./overview.js";
import { SalesImports } from "./sales-imports.js";

type Caller = { session: { activeOrganizationId: string } };

/** The guard has checked that the caller still belongs to the session's company. */
@Controller("api")
export class SalesController {
  constructor(
    private readonly imports: SalesImports,
    private readonly overviews: Overviews,
  ) {}

  @Get("overview")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  async overview(@Session() { session }: Caller, @Query() query: unknown) {
    // Wrapped, because an empty answer would not be valid JSON.
    return {
      overview: await this.overviews.show(
        session.activeOrganizationId,
        check(OverviewQuery, query),
      ),
    };
  }

  @Get("profit-change")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  async profitChange(@Session() { session }: Caller, @Query() query: unknown) {
    return {
      profitChange: await this.overviews.explain(
        session.activeOrganizationId,
        check(ProfitChangeQuery, query),
      ),
    };
  }

  @Get("price-ideas")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  priceIdeas(@Session() { session }: Caller, @Query() query: unknown) {
    return this.overviews.priceIdeas(session.activeOrganizationId, check(OverviewQuery, query));
  }

  @Get("filter-choices")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  choices(@Session() { session }: Caller) {
    return this.overviews.choices(session.activeOrganizationId);
  }

  @Get("imports")
  @MemberHasPermission({ permissions: { data: ["read"] } })
  list(@Session() { session }: Caller) {
    return this.imports.list(session.activeOrganizationId);
  }

  @Get("imports/:id/rejected")
  @MemberHasPermission({ permissions: { data: ["import"] } })
  rejected(@Session() { session }: Caller, @Param("id", ParseUUIDPipe) id: string) {
    return this.imports.rejectedRows(session.activeOrganizationId, id);
  }

  @Post("imports")
  @MemberHasPermission({ permissions: { data: ["import"] } })
  start(@Session() { session }: Caller, @Body() body: unknown) {
    return this.imports.start(session.activeOrganizationId, check(NewImport, body));
  }

  @Post("imports/:id/rows")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { data: ["import"] } })
  addRows(
    @Session() { session }: Caller,
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
  ) {
    return this.imports.addRows(session.activeOrganizationId, id, check(ImportRows, body));
  }

  @Post("imports/:id/publish")
  @MemberHasPermission({ permissions: { data: ["import"] } })
  publish(@Session() { session }: Caller, @Param("id", ParseUUIDPipe) id: string) {
    return this.imports.publish(session.activeOrganizationId, id);
  }

  @Post("demo-sales")
  @MemberHasPermission({ permissions: { data: ["import"] } })
  addDemo(@Session() { session }: Caller) {
    return this.imports.addDemo(session.activeOrganizationId);
  }

  @Delete("sales")
  @HttpCode(204)
  @MemberHasPermission({ permissions: { data: ["delete"] } })
  deleteAll(@Session() { session }: Caller) {
    return this.imports.deleteAll(session.activeOrganizationId);
  }
}
