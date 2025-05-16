import { Injectable, Inject } from '@nestjs/common';
import { Partner } from '../../models/partner.model';
import { TracerService } from '../../../shared/services/tracer/tracer.service';
import { RequestStorageService } from '../../../shared/services/request-storage/request-storage.service';

@Injectable()
export class PartnerDetailsService {
  constructor(
    @Inject('PARTNER_REPOSITORY')
    private readonly partnerRepository: typeof Partner,
    private readonly tracerService: TracerService,
    private readonly requestStorage: RequestStorageService,
  ) {}

  async findAll(params: object): Promise<Partner[]> {
    const span = this.tracerService.traceDBOperations(
      this.requestStorage.get('active-span'),
      'findall',
      Partner.tableName,
    );
    try {
      const result = await this.partnerRepository.findAll(params);
      this.tracerService.finishSpanWithResult(span, 200, null);
      return result;
    } catch (err) {
      // Log the error before throwing
      console.error('Error in PartnerDetailsService.findAll:', err);
      this.tracerService.finishSpanWithResult(span, null, true);
      throw err;
    }
  }
}
