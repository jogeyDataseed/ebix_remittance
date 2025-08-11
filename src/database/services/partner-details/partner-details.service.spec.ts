import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService, ConfigModule } from '@nestjs/config';
import { PartnerDetailsService } from './partner-details.service';
import { SharedModule } from '../../../shared/shared.module';
import { TracerService } from '../../../shared/services/tracer/tracer.service';
import { repositoryProviders } from '../../providers/model-repository.provider';
import { databaseProviders } from '../../providers/database.provider';
import { RequestStorageService } from '../../../shared/services/request-storage/request-storage.service';

describe('PartnerDetailsService', () => {
  let service: PartnerDetailsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [SharedModule, ConfigModule.forRoot({ isGlobal: true })],
      providers: [
        PartnerDetailsService,
        TracerService,
        RequestStorageService,
        ...repositoryProviders,
        ...databaseProviders,
        ConfigService,
      ],
    }).compile();

    service = module.get<PartnerDetailsService>(PartnerDetailsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
