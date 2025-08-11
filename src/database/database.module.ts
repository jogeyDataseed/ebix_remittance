import { Module } from '@nestjs/common';
import { databaseProviders } from './providers/database.provider';
import { repositoryProviders } from './providers/model-repository.provider';
import { ConfigService } from '@nestjs/config';
import { SharedModule } from '../shared/shared.module';
import { PartnerDetailsService } from './services/partner-details/partner-details.service';
import { UserDetailsService } from './services/user-details/user-details.service';

@Module({
  imports: [SharedModule],
  providers: [
    ...databaseProviders,
    ...repositoryProviders,
    ConfigService,
    PartnerDetailsService,
    UserDetailsService,
  ],
  exports: [
    ...databaseProviders,
    ...repositoryProviders,
    PartnerDetailsService,
    UserDetailsService,
  ],
})
export class DatabaseModule {}
